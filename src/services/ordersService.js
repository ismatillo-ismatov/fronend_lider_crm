import api, { publicApi } from './api.js';
import { decodeJwtPayload, getAuthItem, getBridgeAccessToken } from '../utils/authStorage.js';
import {
  getCachedProductsList,
  getMappedProductForStream,
  getStreamMetadataById,
  productsService,
} from './productsService.js';
import { paymentsService } from './paymentsService.js';
import { usersService } from './usersService.js';

export function roundCurrency(val) {
  const num = Number(val);
  if (Number.isNaN(num) || !Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

const LEGACY_ORDER_STORAGE_KEYS = [
  'lider_crm_orders_cache',
  'lider_crm_order_overrides',
  'lider_crm_products_price_map',
  'lider_crm_sync_signal',
];

function clearLegacyOrdersLocalStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      LEGACY_ORDER_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    }
  } catch {
    // ignore storage errors
  }
}

clearLegacyOrdersLocalStorage();

let ordersBroadcastChannel = null;

function getOrdersBroadcastChannel() {
  if (ordersBroadcastChannel) return ordersBroadcastChannel;
  try {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      ordersBroadcastChannel = new BroadcastChannel('lider_crm_orders_channel');
      ordersBroadcastChannel.onmessage = () => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('orders:updated'));
        }
      };
    }
  } catch {
    // ignore
  }
  return ordersBroadcastChannel;
}

getOrdersBroadcastChannel();

function emitOrdersUpdatedSignal() {
  try {
    const ch = getOrdersBroadcastChannel();
    if (ch) {
      ch.postMessage({ type: 'orders:updated', ts: Date.now() });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('orders:updated'));
    }
  } catch {
    // ignore
  }
}

function normalizeStatusValue(st) {
  const s = String(st || '').trim().toLowerCase();
  if (s === 'callback') return 'calback';
  return s;
}

async function getMemoryProductsMap() {
  let list = getCachedProductsList();
  if (!Array.isArray(list) || list.length === 0) {
    try {
      list = await productsService.getProducts();
    } catch {
      list = [];
    }
  }
  const map = {};
  (Array.isArray(list) ? list : []).forEach((p) => {
    const pid = p?.id ?? p?.pk;
    if (pid) {
      map[String(pid)] = {
        price: parseFloat(p.price) || 0,
        edvirtiser_share:
          parseFloat(
            p.edvirtiser_share ??
              p.affiliate_reward ??
              p.advertiser_share ??
              p.targetolog_share
          ) || 0,
        name_uz: p.name_uz || p.name || '',
      };
    }
  });
  return map;
}

function enrichOrderFromBackend(order, productsMap = {}) {
  if (!order || typeof order !== 'object') return order;
  const merged = { ...order };

  const rawStream = merged.stream ?? merged.stream_id;
  const streamId =
    rawStream && typeof rawStream === 'object'
      ? rawStream.id ?? rawStream.pk
      : rawStream;
  if (streamId !== undefined && streamId !== null && streamId !== '') {
    merged.stream = streamId;
  }

  const sMeta = streamId ? getStreamMetadataById(streamId) : null;
  if (sMeta) {
    if (!merged.stream_name && sMeta.name) {
      merged.stream_name = sMeta.name;
    }
    if (!merged.product_name && sMeta.product_name) {
      merged.product_name = sMeta.product_name;
    }
    if (
      !merged.affiliate_username &&
      (sMeta.affiliate_username || sMeta.owner_username || sMeta.username)
    ) {
      merged.affiliate_username =
        sMeta.affiliate_username || sMeta.owner_username || sMeta.username;
    }
  } else if (rawStream && typeof rawStream === 'object') {
    if (!merged.stream_name && rawStream.name) {
      merged.stream_name = rawStream.name;
    }
    const objAffiliate =
      rawStream.affiliate_username || rawStream.owner_username || rawStream.username;
    if (!merged.affiliate_username && objAffiliate) {
      merged.affiliate_username = objAffiliate;
    }
  }

  const rawProd =
    merged.product ??
    sMeta?.product ??
    (streamId ? getMappedProductForStream(streamId) : null);
  const prodId =
    rawProd && typeof rawProd === 'object' ? rawProd.id ?? rawProd.pk : rawProd;

  if (prodId !== undefined && prodId !== null && prodId !== '') {
    merged.product = prodId;
  }

  let prodInfo = prodId ? productsMap[String(prodId)] || null : null;
  if (!prodInfo && typeof rawProd === 'string' && rawProd.trim()) {
    const lowerRaw = rawProd.trim().toLowerCase();
    prodInfo =
      Object.values(productsMap).find(
        (p) => String(p?.name_uz || '').trim().toLowerCase() === lowerRaw
      ) || null;
  }
  if (!prodInfo && merged.product_name) {
    const lowerName = String(merged.product_name).trim().toLowerCase();
    prodInfo =
      Object.values(productsMap).find(
        (p) => String(p?.name_uz || '').trim().toLowerCase() === lowerName
      ) || null;
  }
  const rawOrderPrice = parseFloat(order.price) || 0;
  if (!prodInfo && rawOrderPrice > 0) {
    prodInfo =
      Object.values(productsMap).find(
        (p) => p?.price > 0 && Math.abs(p.price - rawOrderPrice) < 0.01
      ) || null;
  }

  const numericPrice =
    rawOrderPrice ||
    (rawProd && typeof rawProd === 'object' ? parseFloat(rawProd.price) : 0) ||
    parseFloat(prodInfo?.price) ||
    0;

  merged.price = numericPrice > 0 ? String(numericPrice) : order.price || '0';
  if (!merged.product_name && prodInfo?.name_uz) {
    merged.product_name = prodInfo.name_uz;
  }

  const shareVal =
    parseFloat(order.edvirtiser_share) ||
    parseFloat(order.affiliate_reward) ||
    parseFloat(order.advertiser_share) ||
    parseFloat(order.targetolog_share) ||
    parseFloat(order.affiliate_share) ||
    (rawProd && typeof rawProd === 'object'
      ? parseFloat(
          rawProd.edvirtiser_share ??
            rawProd.affiliate_reward ??
            rawProd.advertiser_share ??
            rawProd.targetolog_share
        )
      : 0) ||
    parseFloat(prodInfo?.edvirtiser_share) ||
    0;

  if (shareVal > 0) {
    merged.edvirtiser_share = roundCurrency(shareVal);
    merged.affiliate_reward = roundCurrency(shareVal);
  }

  if (
    order.courier_reward !== undefined &&
    order.courier_reward !== null &&
    order.courier_reward !== ''
  ) {
    const parsedReward = parseFloat(order.courier_reward);
    if (!Number.isNaN(parsedReward)) {
      merged.courier_reward = parsedReward;
    }
  }

  if (
    order.operator_reward !== undefined &&
    order.operator_reward !== null &&
    order.operator_reward !== ''
  ) {
    const parsedOpReward = parseFloat(order.operator_reward);
    if (!Number.isNaN(parsedOpReward)) {
      merged.operator_reward = parsedOpReward;
    }
  }

  return merged;
}

export function getOrderCourierReward(order) {
  const raw = order?.courier_reward;
  if (raw !== undefined && raw !== null && raw !== '') {
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 30000;
}

export function getOrderOperatorReward(order) {
  const raw = order?.operator_reward;
  if (raw !== undefined && raw !== null && raw !== '') {
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 4000;
}

export function getOrderAffiliateShare(order) {
  if (!order || typeof order !== 'object') return 0;
  const candidates = [
    order.edvirtiser_share,
    order.affiliate_reward,
    order.advertiser_share,
    order.targetolog_share,
    order.affiliate_share,
    order.product && typeof order.product === 'object'
      ? order.product.edvirtiser_share ??
        order.product.affiliate_reward ??
        order.product.advertiser_share ??
        order.product.targetolog_share
      : undefined,
  ];
  for (const raw of candidates) {
    if (raw !== undefined && raw !== null && raw !== '') {
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed) && parsed > 0) {
        return roundCurrency(parsed);
      }
    }
  }
  return 0;
}

export function computeAffiliateBalances(
  orders = [],
  paymentRequests = [],
  user = null,
  userProfile = null
) {
  const list = Array.isArray(orders) ? orders : [];
  const reqs = Array.isArray(paymentRequests) ? paymentRequests : [];

  const activeToken = user?.token || getAuthItem('access_token');
  const jwtClaims = activeToken ? decodeJwtPayload(activeToken) : null;
  const currentUserId =
    user?.id ?? userProfile?.id ?? userProfile?.pk ?? jwtClaims?.user_id ?? null;
  const currentUsername = String(
    user?.username || userProfile?.username || getAuthItem('username') || ''
  )
    .trim()
    .toLowerCase();
  const rawRole = String(
    user?.role || userProfile?.role || getAuthItem('user_role') || ''
  )
    .trim()
    .toLowerCase();
  const isAffiliateRole =
    rawRole === 'affiliate' || rawRole === 'affiliete' || rawRole === 'targetolog';

  const holdStatuses = new Set([
    'new',
    'accepted',
    'ready',
    'delivering',
    'later',
    'hold',
    'calback',
  ]);

  const anyOrderMatchesCurrentAffiliate =
    isAffiliateRole &&
    currentUsername &&
    list.some(
      (o) =>
        String(o?.affiliate_username || '').trim().toLowerCase() === currentUsername
    );

  const affiliateOrders = anyOrderMatchesCurrentAffiliate
    ? list.filter((o) => {
        const affUname = String(o?.affiliate_username || '').trim().toLowerCase();
        return !affUname || affUname === currentUsername;
      })
    : list;

  const completedOrders = affiliateOrders.filter((o) => {
    const st = normalizeStatusValue(o?.status);
    return st === 'delivered' || st === 'archived';
  });

  const holdOrders = affiliateOrders.filter((o) =>
    holdStatuses.has(normalizeStatusValue(o?.status))
  );

  const ownRequests = reqs.filter((r) => {
    if (!isAffiliateRole && !currentUserId && !currentUsername) return true;
    const reqUserId =
      r?.user && typeof r.user === 'object' ? r.user.id ?? r.user.pk : r?.user;
    const reqUsername = String(
      r?.username ||
        r?.user_username ||
        (r?.user && typeof r.user === 'object' ? r.user.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      reqUserId !== undefined &&
      reqUserId !== null &&
      reqUserId !== ''
    ) {
      if (String(reqUserId) === String(currentUserId)) return true;
      if (currentUsername && String(reqUserId).trim().toLowerCase() === currentUsername) {
        return true;
      }
      return false;
    }

    if (currentUsername && reqUsername) {
      return reqUsername === currentUsername;
    }

    return true;
  });

  const totalEarned = roundCurrency(
    completedOrders.reduce((sum, o) => sum + getOrderAffiliateShare(o), 0)
  );
  const holdBalance = roundCurrency(
    holdOrders.reduce((sum, o) => sum + getOrderAffiliateShare(o), 0)
  );
  const deliveredPriceSum = roundCurrency(
    completedOrders.reduce((sum, o) => sum + (parseFloat(o?.price) || 0), 0)
  );
  const holdPriceSum = roundCurrency(
    holdOrders.reduce((sum, o) => sum + (parseFloat(o?.price) || 0), 0)
  );

  const pendingPayouts = roundCurrency(
    ownRequests
      .filter((r) => String(r?.status || '').trim().toLowerCase() === 'pending')
      .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0)
  );

  const paidAmount = roundCurrency(
    ownRequests
      .filter((r) => String(r?.status || '').trim().toLowerCase() === 'paid')
      .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0)
  );

  const deductedPayouts = roundCurrency(pendingPayouts + paidAmount);
  const netShareBalance = Math.max(0, roundCurrency(totalEarned - deductedPayouts));

  let availableBalance = netShareBalance;

  const rawProfileBalance =
    userProfile?.balance ??
    userProfile?.main_balance ??
    userProfile?.main_balances ??
    userProfile?.available_balance ??
    user?.balance ??
    user?.main_balance;

  if (
    rawProfileBalance !== undefined &&
    rawProfileBalance !== null &&
    rawProfileBalance !== ''
  ) {
    const parsedProfileBal = roundCurrency(parseFloat(rawProfileBalance));
    if (!Number.isNaN(parsedProfileBal) && parsedProfileBal >= 0) {
      const isMistakenPriceSum =
        deliveredPriceSum > 0 &&
        totalEarned > 0 &&
        Math.abs(deliveredPriceSum - totalEarned) >= 0.01 &&
        Math.abs(parsedProfileBal - deliveredPriceSum) < 0.01;

      if (!isMistakenPriceSum) {
        if (
          deductedPayouts > 0 &&
          totalEarned > 0 &&
          Math.abs(parsedProfileBal - totalEarned) < 0.01
        ) {
          availableBalance = netShareBalance;
        } else if (
          parsedProfileBal > 0 ||
          totalEarned === 0 ||
          deductedPayouts >= totalEarned
        ) {
          availableBalance = parsedProfileBal;
        }
      }
    }
  }

  return {
    totalEarned,
    holdBalance,
    pendingPayouts,
    paidAmount,
    availableBalance,
    deliveredPriceSum,
    holdPriceSum,
    deliveredCount: completedOrders.length,
    ownRequests,
  };
}

export function computeOperatorBalances(orders = [], paymentRequests = [], user = null) {
  const list = Array.isArray(orders) ? orders : [];
  const reqs = Array.isArray(paymentRequests) ? paymentRequests : [];

  const jwtClaims = user?.token ? decodeJwtPayload(user.token) : null;
  const currentUserId = user?.id ?? jwtClaims?.user_id ?? null;
  const currentUsername = String(user?.username || '').trim().toLowerCase();
  const rawRole = String(user?.role || '').trim().toLowerCase();
  const isOperatorRole = rawRole === 'operator' || rawRole === 'oprator';

  const completedOrders = list.filter((o) => {
    const st = normalizeStatusValue(o?.status);
    return st === 'delivered' || st === 'archived';
  });

  const anyOrderHasOperatorField = list.some(
    (o) =>
      o &&
      typeof o === 'object' &&
      ('operator' in o || 'operator_id' in o || 'operator_username' in o)
  );

  const anyCompletedAssigned = completedOrders.some((o) => {
    const rawOperator = o?.operator ?? o?.operator_id;
    return (
      (rawOperator !== undefined && rawOperator !== null && rawOperator !== '') ||
      Boolean(o?.operator_username)
    );
  });

  const operatorDeliveredOrders = completedOrders.filter((o) => {
    if (!isOperatorRole) {
      return true;
    }
    if (!anyOrderHasOperatorField || !anyCompletedAssigned) {
      return true;
    }

    const rawOperator = o?.operator ?? o?.operator_id;
    const orderOperatorId =
      rawOperator && typeof rawOperator === 'object'
        ? rawOperator.id ?? rawOperator.pk
        : rawOperator;
    const orderOperatorUsername = String(
      o?.operator_username ||
        (rawOperator && typeof rawOperator === 'object' ? rawOperator.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      orderOperatorId !== undefined &&
      orderOperatorId !== null &&
      orderOperatorId !== ''
    ) {
      if (String(orderOperatorId) === String(currentUserId)) {
        return true;
      }
      if (currentUsername && String(orderOperatorId).trim().toLowerCase() === currentUsername) {
        return true;
      }
    }

    if (currentUsername && orderOperatorUsername) {
      return orderOperatorUsername === currentUsername;
    }

    return false;
  });

  const ownRequests = reqs.filter((r) => {
    if (!isOperatorRole) return true;
    const reqUserId =
      r?.user && typeof r.user === 'object' ? r.user.id ?? r.user.pk : r?.user;
    const reqUsername = String(
      r?.username ||
        r?.user_username ||
        (r?.user && typeof r.user === 'object' ? r.user.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      reqUserId !== undefined &&
      reqUserId !== null &&
      reqUserId !== ''
    ) {
      return String(reqUserId) === String(currentUserId);
    }

    if (currentUsername && reqUsername) {
      return reqUsername === currentUsername;
    }

    return true;
  });

  const totalEarned = operatorDeliveredOrders.reduce(
    (sum, o) => sum + getOrderOperatorReward(o),
    0
  );

  const pendingPayouts = ownRequests
    .filter((r) => String(r?.status || '').trim().toLowerCase() === 'pending')
    .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0);

  const paidAmount = ownRequests
    .filter((r) => String(r?.status || '').trim().toLowerCase() === 'paid')
    .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0);

  const availableBalance = totalEarned - (pendingPayouts + paidAmount);

  return {
    totalEarned,
    pendingPayouts,
    paidAmount,
    availableBalance,
    deliveredCount: operatorDeliveredOrders.length,
    operatorDeliveredOrders,
    ownRequests,
  };
}

export function computeCourierBalances(orders = [], paymentRequests = [], user = null) {
  const list = Array.isArray(orders) ? orders : [];
  const reqs = Array.isArray(paymentRequests) ? paymentRequests : [];

  const jwtClaims = user?.token ? decodeJwtPayload(user.token) : null;
  const currentUserId = user?.id ?? jwtClaims?.user_id ?? null;
  const currentUsername = String(user?.username || '').trim().toLowerCase();
  const rawRole = String(user?.role || '').trim().toLowerCase();
  const isCourierRole = rawRole === 'courier' || rawRole === 'kuryer';

  const completedOrders = list.filter((o) => {
    const st = normalizeStatusValue(o?.status);
    return st === 'delivered' || st === 'archived';
  });

  const anyOrderHasCourierField = list.some(
    (o) =>
      o &&
      typeof o === 'object' &&
      ('courier' in o || 'courier_id' in o || 'courier_username' in o)
  );

  const anyCompletedAssigned = completedOrders.some((o) => {
    const rawCourier = o?.courier ?? o?.courier_id;
    return (
      (rawCourier !== undefined && rawCourier !== null && rawCourier !== '') ||
      Boolean(o?.courier_username)
    );
  });

  const courierDeliveredOrders = completedOrders.filter((o) => {
    if (!isCourierRole) {
      return true;
    }
    if (!anyOrderHasCourierField || !anyCompletedAssigned) {
      return true;
    }

    const rawCourier = o?.courier ?? o?.courier_id;
    const orderCourierId =
      rawCourier && typeof rawCourier === 'object'
        ? rawCourier.id ?? rawCourier.pk
        : rawCourier;
    const orderCourierUsername = String(
      o?.courier_username ||
        (rawCourier && typeof rawCourier === 'object' ? rawCourier.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      orderCourierId !== undefined &&
      orderCourierId !== null &&
      orderCourierId !== ''
    ) {
      return String(orderCourierId) === String(currentUserId);
    }

    if (currentUsername && orderCourierUsername) {
      return orderCourierUsername === currentUsername;
    }

    return false;
  });

  const ownRequests = reqs.filter((r) => {
    if (!isCourierRole) return true;
    const reqUserId =
      r?.user && typeof r.user === 'object' ? r.user.id ?? r.user.pk : r?.user;
    const reqUsername = String(
      r?.username ||
        r?.user_username ||
        (r?.user && typeof r.user === 'object' ? r.user.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      reqUserId !== undefined &&
      reqUserId !== null &&
      reqUserId !== ''
    ) {
      return String(reqUserId) === String(currentUserId);
    }

    if (currentUsername && reqUsername) {
      return reqUsername === currentUsername;
    }

    return true;
  });

  const totalEarned = courierDeliveredOrders.reduce(
    (sum, o) => sum + getOrderCourierReward(o),
    0
  );

  const pendingPayouts = ownRequests
    .filter((r) => String(r?.status || '').trim().toLowerCase() === 'pending')
    .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0);

  const paidAmount = ownRequests
    .filter((r) => String(r?.status || '').trim().toLowerCase() === 'paid')
    .reduce((sum, r) => sum + (Number(r?.amount) || 0), 0);

  const availableBalance = totalEarned - (pendingPayouts + paidAmount);

  return {
    totalEarned,
    pendingPayouts,
    paidAmount,
    availableBalance,
    deliveredCount: courierDeliveredOrders.length,
    courierDeliveredOrders,
    ownRequests,
  };
}

function filterOrdersList(list = [], params = {}) {
  return list.filter((order) => {
    if (params.status && params.status !== 'all') {
      if (normalizeStatusValue(order.status) !== normalizeStatusValue(params.status)) {
        return false;
      }
    }
    if (params.product) {
      if (String(order.product) !== String(params.product)) {
        return false;
      }
    }
    if (params.stream) {
      if (String(order.stream) !== String(params.stream)) {
        return false;
      }
    }
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      const matchName = order.customer_name?.toLowerCase().includes(q);
      const matchPhone = order.customer_phone?.toLowerCase().includes(q);
      const matchId = String(order.pk || order.id || '').includes(q);
      const matchQr = String(order.qr_code || '').toLowerCase().includes(q);
      const matchAddress = String(order.address || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchId && !matchQr && !matchAddress) {
        return false;
      }
    }
    if (params.from_date && order.created_at) {
      const orderDate = new Date(order.created_at).toISOString().slice(0, 10);
      if (orderDate < params.from_date) return false;
    }
    if (params.to_date && order.created_at) {
      const orderDate = new Date(order.created_at).toISOString().slice(0, 10);
      if (orderDate > params.to_date) return false;
    }
    return true;
  });
}

function computeStatsAndFinancesFromOrders(
  orders = [],
  paymentRequests = [],
  userProfile = null
) {
  const countBy = (st) =>
    orders.filter((o) => normalizeStatusValue(o.status) === normalizeStatusValue(st)).length;

  let totalPriceSum = 0;

  orders.forEach((o) => {
    const p = parseFloat(o.price) || 0;
    const st = normalizeStatusValue(o.status);
    if (st !== 'canceled' && st !== 'returned') {
      totalPriceSum += p;
    }
  });

  const affiliateFin = computeAffiliateBalances(
    orders,
    paymentRequests,
    null,
    userProfile
  );

  const calbackCount = countBy('calback');

  return {
    statistics: {
      total_orders: orders.length,
      new_orders: countBy('new'),
      accepted_orders: countBy('accepted'),
      ready_orders: countBy('ready'),
      delivering_orders: countBy('delivering'),
      deliveriting_orders: countBy('delivering'),
      delivered_orders: countBy('delivered'),
      later_orders: countBy('later'),
      hold_orders: countBy('hold'),
      calback_orders: calbackCount,
      callback_orders: calbackCount,
      archived_orders: countBy('archived'),
      returned_orders: countBy('returned'),
      canceled_orders: countBy('canceled'),
    },
    finances: {
      main_balance: affiliateFin.availableBalance,
      main_balances: affiliateFin.availableBalance,
      total_earned_share: affiliateFin.totalEarned,
      hold_balance: affiliateFin.holdBalance,
      total_turnover: affiliateFin.deliveredPriceSum,
      hold_price_sum: affiliateFin.holdPriceSum,
      all_orders_sum: roundCurrency(totalPriceSum),
      paid_amount: affiliateFin.paidAmount,
      pending_payouts: affiliateFin.pendingPayouts,
    },
  };
}

async function fetchCurrentUserProfileRecord() {
  const currentUsername = String(getAuthItem('username') || '').trim().toLowerCase();
  const activeToken = getAuthItem('access_token');
  const jwtClaims = activeToken ? decodeJwtPayload(activeToken) : null;
  const currentUserId = jwtClaims?.user_id ?? null;

  try {
    const usersList = await usersService.getUsers();
    const list = Array.isArray(usersList) ? usersList : [];
    if (list.length === 1) {
      return list[0];
    }
    const matched = list.find((u) => {
      if (
        currentUserId !== null &&
        currentUserId !== undefined &&
        String(u?.id ?? u?.pk) === String(currentUserId)
      ) {
        return true;
      }
      if (
        currentUsername &&
        String(u?.username || '').trim().toLowerCase() === currentUsername
      ) {
        return true;
      }
      return false;
    });
    if (matched) return matched;
  } catch {
    // ignore
  }
  return null;
}

async function fetchBackendOrdersRaw() {
  try {
    const response = await api.get('/api/orders/orders/');
    return response.data;
  } catch (err) {
    const status = err.response?.status;
    const bridgeToken = getBridgeAccessToken();
    if ((status === 401 || status === 403) && bridgeToken) {
      try {
        const bridgeRes = await publicApi.get('/api/orders/orders/', {
          headers: { Authorization: `Bearer ${bridgeToken}` },
        });
        return bridgeRes.data;
      } catch {
        // continue fallback
      }
    }
    try {
      const pubRes = await publicApi.get('/api/orders/orders/');
      return pubRes.data;
    } catch {
      if (status === 403 || status === 404) {
        return [];
      }
      throw err;
    }
  }
}

export const ordersService = {
  // Yangi buyurtma yaratish (POST /api/orders/orders/)
  createOrder: async (orderData) => {
    let response;
    try {
      response = await publicApi.post('/api/orders/orders/', orderData);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        response = await api.post('/api/orders/orders/', orderData);
      } else {
        throw err;
      }
    }

    emitOrdersUpdatedSignal();
    return response.data;
  },

  // Buyurtmalar ro'yxatini backenddan olish (GET /api/orders/orders/)
  getOrders: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    const [rawData, productsMap] = await Promise.all([
      fetchBackendOrdersRaw(),
      getMemoryProductsMap(),
      productsService.getStreams().catch(() => []),
    ]);

    const rawList = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.results)
      ? rawData.results
      : [];

    const enrichedList = rawList
      .map((o) => enrichOrderFromBackend(o, productsMap))
      .sort((a, b) => Number(b.id ?? b.pk ?? 0) - Number(a.id ?? a.pk ?? 0));

    return filterOrdersList(enrichedList, cleanParams);
  },

  // Dashboard statistikasi va moliyaviy balanslar
  getDashboardStats: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        cleanParams[k] = v;
      }
    });

    const [orders, paymentRequests, userProfile] = await Promise.all([
      ordersService.getOrders(cleanParams).catch(() => []),
      paymentsService.getPaymentRequests().catch(() => []),
      fetchCurrentUserProfileRecord().catch(() => null),
    ]);

    const computed = computeStatsAndFinancesFromOrders(
      orders,
      paymentRequests,
      userProfile
    );

    try {
      const response = await api.get('/api/orders/dashboard/', { params: cleanParams });
      const raw = response.data || {};
      const bStats =
        raw.statistics && typeof raw.statistics === 'object' ? raw.statistics : raw;
      const bFin =
        raw.finances && typeof raw.finances === 'object' ? raw.finances : raw;

      const mergedStats = { ...computed.statistics };
      Object.keys(mergedStats).forEach((key) => {
        const backendVal = Number(bStats[key]);
        if (!Number.isNaN(backendVal) && backendVal > 0) {
          mergedStats[key] = Math.max(mergedStats[key], backendVal);
        }
      });

      const resolvedPaid = roundCurrency(
        Number(bFin.paid_amount ?? 0) || computed.finances.paid_amount
      );
      const resolvedPending = roundCurrency(
        Number(bFin.pending_payouts ?? 0) || computed.finances.pending_payouts
      );
      const totalDeducted = roundCurrency(resolvedPaid + resolvedPending);
      const netShareBalance = Math.max(
        0,
        roundCurrency(computed.finances.total_earned_share - totalDeducted)
      );

      const rawBackendMain =
        bFin.main_balance ??
        bFin.main_balances ??
        bFin.available_balance ??
        bFin.balance;
      const hasBackendMain =
        rawBackendMain !== undefined &&
        rawBackendMain !== null &&
        rawBackendMain !== '' &&
        !Number.isNaN(Number(rawBackendMain));
      const backendMainVal = hasBackendMain
        ? roundCurrency(Number(rawBackendMain))
        : null;

      let resolvedMainBalance = computed.finances.main_balance;

      if (backendMainVal !== null && backendMainVal >= 0) {
        const isMistakenPriceSum =
          computed.finances.total_turnover > 0 &&
          computed.finances.total_earned_share > 0 &&
          Math.abs(
            computed.finances.total_turnover - computed.finances.total_earned_share
          ) >= 0.01 &&
          Math.abs(backendMainVal - computed.finances.total_turnover) < 0.01;

        if (!isMistakenPriceSum) {
          if (
            totalDeducted > 0 &&
            computed.finances.total_earned_share > 0 &&
            Math.abs(backendMainVal - computed.finances.total_earned_share) < 0.01
          ) {
            resolvedMainBalance = netShareBalance;
          } else if (
            backendMainVal > 0 ||
            computed.finances.total_earned_share === 0 ||
            totalDeducted >= computed.finances.total_earned_share
          ) {
            resolvedMainBalance = backendMainVal;
          }
        } else {
          resolvedMainBalance = netShareBalance;
        }
      } else {
        resolvedMainBalance = netShareBalance;
      }

      const rawUserProfileBal =
        userProfile?.balance ??
        userProfile?.main_balance ??
        userProfile?.main_balances ??
        userProfile?.available_balance;
      if (
        rawUserProfileBal !== undefined &&
        rawUserProfileBal !== null &&
        rawUserProfileBal !== ''
      ) {
        const parsedUserBal = roundCurrency(parseFloat(rawUserProfileBal));
        const isUserBalMistakenPrice =
          computed.finances.total_turnover > 0 &&
          computed.finances.total_earned_share > 0 &&
          Math.abs(
            computed.finances.total_turnover - computed.finances.total_earned_share
          ) >= 0.01 &&
          Math.abs(parsedUserBal - computed.finances.total_turnover) < 0.01;

        if (!Number.isNaN(parsedUserBal) && parsedUserBal > 0 && !isUserBalMistakenPrice) {
          if (
            totalDeducted > 0 &&
            computed.finances.total_earned_share > 0 &&
            Math.abs(parsedUserBal - computed.finances.total_earned_share) < 0.01
          ) {
            resolvedMainBalance = netShareBalance;
          } else {
            resolvedMainBalance = parsedUserBal;
          }
        }
      }

      const rawBackendHold = bFin.hold_balance ?? bFin.hold_balances;
      const hasBackendHold =
        rawBackendHold !== undefined &&
        rawBackendHold !== null &&
        rawBackendHold !== '' &&
        !Number.isNaN(Number(rawBackendHold));
      const backendHoldVal = hasBackendHold
        ? roundCurrency(Number(rawBackendHold))
        : null;

      let resolvedHoldBalance = computed.finances.hold_balance;
      if (backendHoldVal !== null && backendHoldVal > 0) {
        const isMistakenHoldPrice =
          computed.finances.hold_price_sum > 0 &&
          computed.finances.hold_balance > 0 &&
          Math.abs(
            computed.finances.hold_price_sum - computed.finances.hold_balance
          ) >= 0.01 &&
          Math.abs(backendHoldVal - computed.finances.hold_price_sum) < 0.01;
        if (!isMistakenHoldPrice) {
          resolvedHoldBalance = backendHoldVal;
        }
      }

      return {
        statistics: mergedStats,
        finances: {
          ...computed.finances,
          main_balance: resolvedMainBalance,
          main_balances: resolvedMainBalance,
          hold_balance: resolvedHoldBalance,
          paid_amount: resolvedPaid,
          pending_payouts: resolvedPending,
        },
      };
    } catch {
      // Agar /api/orders/dashboard/ xato qaytarsa yoki ruxsat bo'lmasa, buyurtmalar / oqimlardan hisoblangan natijani qaytaramiz
      if (computed.statistics.total_orders === 0) {
        try {
          const streams = await productsService.getStreams();
          const streamOrdersTotal = (Array.isArray(streams) ? streams : []).reduce(
            (sum, s) => sum + (Number(s.orders_count ?? 0) || 0),
            0
          );
          if (streamOrdersTotal > 0) {
            computed.statistics.total_orders = streamOrdersTotal;
            computed.statistics.new_orders = streamOrdersTotal;
          }
        } catch {
          // ignore
        }
      }
      return computed;
    }
  },

  // Buyurtma holatini yoki kuryerini o'zgartirish (PATCH /api/orders/orders/{id}/)
  updateOrder: async (id, data) => {
    const backendPayload = { ...data };
    delete backendPayload.courier_username;
    delete backendPayload.operator_username;
    if (
      backendPayload.courier !== undefined &&
      backendPayload.courier !== null &&
      Number.isNaN(Number(backendPayload.courier))
    ) {
      delete backendPayload.courier;
    }
    if (
      backendPayload.operator !== undefined &&
      backendPayload.operator !== null &&
      Number.isNaN(Number(backendPayload.operator))
    ) {
      delete backendPayload.operator;
    }

    try {
      const response = await api.patch(`/api/orders/orders/${id}/`, backendPayload);
      let resData = response.data;
      if (
        backendPayload.courier &&
        resData &&
        typeof resData === 'object' &&
        'courier' in resData &&
        !resData.courier
      ) {
        const bridgeToken = getBridgeAccessToken();
        if (bridgeToken) {
          try {
            const bridgeAssignRes = await publicApi.patch(
              `/api/orders/orders/${id}/`,
              { courier: Number(backendPayload.courier) },
              { headers: { Authorization: `Bearer ${bridgeToken}` } }
            );
            resData = bridgeAssignRes.data || resData;
          } catch {
            // ignore
          }
        }
      }
      emitOrdersUpdatedSignal();
      return resData;
    } catch (err) {
      if (
        err.response?.status === 400 &&
        backendPayload.courier !== undefined &&
        Object.keys(backendPayload).length > 1
      ) {
        try {
          const withoutCourier = { ...backendPayload };
          delete withoutCourier.courier;
          const retryRes = await api.patch(`/api/orders/orders/${id}/`, withoutCourier);
          const bridgeToken = getBridgeAccessToken();
          if (bridgeToken && backendPayload.courier) {
            try {
              await publicApi.patch(
                `/api/orders/orders/${id}/`,
                { courier: Number(backendPayload.courier) },
                { headers: { Authorization: `Bearer ${bridgeToken}` } }
              );
            } catch {
              // ignore
            }
          }
          emitOrdersUpdatedSignal();
          return retryRes.data;
        } catch {
          // continue
        }
      }
      const bridgeToken = getBridgeAccessToken();
      if (bridgeToken) {
        const bridgeRes = await publicApi.patch(
          `/api/orders/orders/${id}/`,
          backendPayload,
          {
            headers: { Authorization: `Bearer ${bridgeToken}` },
          }
        );
        emitOrdersUpdatedSignal();
        return bridgeRes.data;
      }
      throw err;
    }
  },

  // Holatlar tarixi (GET /api/orders/history/)
  getOrderHistory: async () => {
    try {
      const response = await api.get('/api/orders/history/');
      return response.data;
    } catch (err) {
      const status = err.response?.status;
      const bridgeToken = getBridgeAccessToken();
      if ((status === 401 || status === 403) && bridgeToken) {
        try {
          const bridgeRes = await publicApi.get('/api/orders/history/', {
            headers: { Authorization: `Bearer ${bridgeToken}` },
          });
          return bridgeRes.data;
        } catch {
          // ignore
        }
      }
      if (status === 401 || status === 403 || status === 404) {
        return [];
      }
      throw err;
    }
  },
};
