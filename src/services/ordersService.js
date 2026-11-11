import api, { publicApi } from './api.js';
import { getAuthItem, getBridgeAccessToken } from '../utils/authStorage.js';
import {
  getCachedProductsList,
  getMappedProductForStream,
  getStreamMetadataById,
  productsService,
} from './productsService.js';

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
        edvirtiser_share: parseFloat(p.edvirtiser_share) || 0,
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
  if (!prodInfo && merged.product_name) {
    const lowerName = String(merged.product_name).trim().toLowerCase();
    prodInfo =
      Object.values(productsMap).find(
        (p) => String(p?.name_uz || '').trim().toLowerCase() === lowerName
      ) || null;
  }

  const numericPrice =
    parseFloat(order.price) ||
    (rawProd && typeof rawProd === 'object' ? parseFloat(rawProd.price) : 0) ||
    parseFloat(prodInfo?.price) ||
    0;

  merged.price = numericPrice > 0 ? String(numericPrice) : order.price || '0';
  if (!merged.product_name && prodInfo?.name_uz) {
    merged.product_name = prodInfo.name_uz;
  }

  const shareVal =
    parseFloat(order.edvirtiser_share) ||
    parseFloat(order.advertiser_share) ||
    parseFloat(order.targetolog_share) ||
    (rawProd && typeof rawProd === 'object' ? parseFloat(rawProd.edvirtiser_share) : 0) ||
    parseFloat(prodInfo?.edvirtiser_share) ||
    0;

  if (shareVal > 0) {
    merged.edvirtiser_share = shareVal;
  }

  return merged;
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
      if (!matchName && !matchPhone && !matchId) {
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

function computeStatsAndFinancesFromOrders(orders = []) {
  const countBy = (st) =>
    orders.filter((o) => normalizeStatusValue(o.status) === normalizeStatusValue(st)).length;

  const holdStatuses = new Set([
    'new',
    'accepted',
    'ready',
    'delivering',
    'later',
    'hold',
    'calback',
  ]);

  let deliveredPriceSum = 0;
  let holdPriceSum = 0;
  let totalPriceSum = 0;

  orders.forEach((o) => {
    const p = parseFloat(o.price) || 0;
    const st = normalizeStatusValue(o.status);
    if (st !== 'canceled' && st !== 'returned') {
      totalPriceSum += p;
    }
    if (st === 'delivered' || st === 'archived') {
      deliveredPriceSum += p;
    } else if (holdStatuses.has(st)) {
      holdPriceSum += p;
    }
  });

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
      main_balance: deliveredPriceSum,
      main_balances: deliveredPriceSum,
      hold_balance: holdPriceSum,
      total_turnover: deliveredPriceSum,
      all_orders_sum: totalPriceSum,
      paid_amount: 0,
      pending_payouts: 0,
    },
  };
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

    const orders = await ordersService.getOrders(cleanParams).catch(() => []);
    const computed = computeStatsAndFinancesFromOrders(orders);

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

      return {
        statistics: mergedStats,
        finances: {
          ...computed.finances,
          main_balance: Math.max(
            Number(bFin.main_balance ?? bFin.main_balances ?? 0) || 0,
            computed.finances.main_balance
          ),
          main_balances: Math.max(
            Number(bFin.main_balance ?? bFin.main_balances ?? 0) || 0,
            computed.finances.main_balance
          ),
          hold_balance: Math.max(
            Number(bFin.hold_balance ?? 0) || 0,
            computed.finances.hold_balance
          ),
          paid_amount: Number(bFin.paid_amount ?? 0) || 0,
          pending_payouts: Number(bFin.pending_payouts ?? 0) || 0,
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

    try {
      const response = await api.patch(`/api/orders/orders/${id}/`, backendPayload);
      emitOrdersUpdatedSignal();
      return response.data;
    } catch (err) {
      const bridgeToken = getBridgeAccessToken();
      if (bridgeToken) {
        const bridgeRes = await publicApi.patch(
          `/api/orders/orders/${id}/`,
          backendPayload.status ? { status: backendPayload.status } : backendPayload,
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
