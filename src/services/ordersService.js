import api, { publicApi } from './api.js';
import { getAuthItem, getBridgeAccessToken } from '../utils/authStorage.js';
import { usersService } from './usersService.js';
import {
  getMappedProductForStream,
  getStreamMetadataById,
  productsService,
} from './productsService.js';

const ORDERS_CACHE_KEY = 'lider_crm_orders_cache';
const ORDERS_OVERRIDES_KEY = 'lider_crm_order_overrides';
const PRODUCTS_MAP_CACHE_KEY = 'lider_crm_products_price_map';

function normalizeStatusValue(st) {
  const s = String(st || '').trim().toLowerCase();
  if (s === 'callback') return 'calback';
  return s;
}

function getOrdersCache() {
  try {
    const raw = localStorage.getItem(ORDERS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setLocalJsonIfChanged(key, value) {
  try {
    const nextJson = JSON.stringify(value);
    if (localStorage.getItem(key) !== nextJson) {
      localStorage.setItem(key, nextJson);
    }
  } catch {
    // ignore storage errors
  }
}

function emitCrossTabSyncSignal() {
  try {
    localStorage.setItem('lider_crm_sync_signal', String(Date.now()));
  } catch {
    // ignore
  }
}

function saveOrdersCache(list) {
  setLocalJsonIfChanged(ORDERS_CACHE_KEY, list);
}

function getOrderOverrides() {
  try {
    const raw = localStorage.getItem(ORDERS_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveOrderOverride(id, fields) {
  if (id === undefined || id === null) return;
  try {
    const key = String(id);
    const map = getOrderOverrides();
    map[key] = {
      ...(map[key] || {}),
      ...fields,
      _overrideAt: Date.now(),
    };
    localStorage.setItem(ORDERS_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function getCachedProductsMap() {
  try {
    const raw = localStorage.getItem(PRODUCTS_MAP_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

let lastProductsMapFetchAt = 0;
let inFlightProductsMapPromise = null;
let inFlightOrdersPromise = null;
let lastOrdersFetchAt = 0;
let lastMergedOrdersMemory = null;

async function ensureProductsMap() {
  const existing = getCachedProductsMap();
  const hasExisting = Object.keys(existing).length > 0;
  const now = Date.now();

  if (hasExisting && now - lastProductsMapFetchAt < 30000) {
    return existing;
  }

  if (inFlightProductsMapPromise) {
    return inFlightProductsMapPromise;
  }

  inFlightProductsMapPromise = (async () => {
    try {
      const data = await productsService.getProducts();
      lastProductsMapFetchAt = Date.now();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : [];
      if (list.length > 0) {
        const map = { ...existing };
        list.forEach((p) => {
          const pid = p?.id ?? p?.pk;
          if (pid) {
            map[String(pid)] = {
              price: parseFloat(p.price) || 0,
              edvirtiser_share: parseFloat(p.edvirtiser_share) || 0,
              name_uz: p.name_uz || p.name || '',
            };
          }
        });
        setLocalJsonIfChanged(PRODUCTS_MAP_CACHE_KEY, map);
        return map;
      }
    } catch {
      // ignore
    } finally {
      inFlightProductsMapPromise = null;
    }
    return existing;
  })();

  return hasExisting ? existing : inFlightProductsMapPromise;
}

function enrichOrderWithOverrideAndProduct(order, overridesMap = {}, productsMap = {}) {
  if (!order) return order;
  const id = order.id ?? order.pk;
  const key = id !== undefined && id !== null ? String(id) : null;
  const override = key ? overridesMap[key] || {} : {};

  const merged = {
    ...order,
    ...override,
  };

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
    parseFloat(override.price) ||
    parseFloat(order.price) ||
    (rawProd && typeof rawProd === 'object' ? parseFloat(rawProd.price) : 0) ||
    parseFloat(prodInfo?.price) ||
    0;

  merged.price = numericPrice > 0 ? String(numericPrice) : order.price || '0';
  if (!merged.product_name && prodInfo?.name_uz) {
    merged.product_name = prodInfo.name_uz;
  }

  const shareVal =
    parseFloat(override.edvirtiser_share) ||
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

function mergeOrdersIntoCache(incomingOrders = [], productsMap = {}) {
  const cached = getOrdersCache();
  const overrides = getOrderOverrides();
  const byId = new Map();

  cached.forEach((o) => {
    const id = o?.id ?? o?.pk;
    if (id !== undefined && id !== null) {
      byId.set(String(id), enrichOrderWithOverrideAndProduct(o, overrides, productsMap));
    }
  });

  incomingOrders.forEach((o) => {
    const id = o?.id ?? o?.pk;
    if (id !== undefined && id !== null) {
      const key = String(id);
      const prev = byId.get(key) || {};
      const combined = enrichOrderWithOverrideAndProduct(
        { ...prev, ...o },
        overrides,
        productsMap
      );
      byId.set(key, combined);
    }
  });

  const merged = Array.from(byId.values()).sort(
    (a, b) => Number(b.id ?? b.pk ?? 0) - Number(a.id ?? a.pk ?? 0)
  );
  saveOrdersCache(merged);
  usersService.syncUsersFromOrders(merged);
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

export const ordersService = {
  // Yangi buyurtma yaratish (Vitrinadan buyurtma tushganda barcha operatorlarga ko'rinishi uchun publicApi orqali yuboriladi)
  createOrder: async (orderData) => {
    let created = null;
    try {
      const response = await publicApi.post('/api/orders/orders/', orderData);
      created = response.data;
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        try {
          const response = await api.post('/api/orders/orders/', orderData);
          created = response.data;
        } catch (innerErr) {
          if (innerErr.response?.status === 400 && orderData.stream) {
            const { stream: _ignored, ...withoutStream } = orderData;
            const retryRes = await api.post('/api/orders/orders/', withoutStream);
            created = retryRes.data;
          } else {
            throw innerErr;
          }
        }
      } else if (status === 400 && orderData.stream) {
        const { stream: _ignored, ...withoutStream } = orderData;
        const retryRes = await publicApi.post('/api/orders/orders/', withoutStream);
        created = retryRes.data;
      } else {
        throw err;
      }
    }

    const streamMeta = orderData.stream ? getStreamMetadataById(orderData.stream) : null;
    const productsMap = getCachedProductsMap();
    const prodInfo = orderData.product ? productsMap[String(orderData.product)] : null;
    const resolvedShare =
      parseFloat(orderData.edvirtiser_share) ||
      parseFloat(prodInfo?.edvirtiser_share) ||
      0;

    const id = created?.id ?? created?.pk;
    if (id !== undefined && id !== null) {
      const initialFields = {
        ...(orderData.product ? { product: orderData.product } : {}),
        ...(orderData.price ? { price: String(orderData.price) } : {}),
        ...(orderData.product_name ? { product_name: orderData.product_name } : {}),
        ...(resolvedShare > 0 ? { edvirtiser_share: resolvedShare } : {}),
        ...(orderData.stream ? { stream: orderData.stream } : {}),
        ...(streamMeta?.name ? { stream_name: streamMeta.name } : {}),
        ...(streamMeta?.affiliate_username || streamMeta?.owner_username || streamMeta?.username
          ? {
              affiliate_username:
                streamMeta.affiliate_username ||
                streamMeta.owner_username ||
                streamMeta.username,
            }
          : {}),
        status: created.status || orderData.status || 'new',
      };
      saveOrderOverride(id, initialFields);
      const merged = mergeOrdersIntoCache([{ ...orderData, ...created, ...initialFields }], productsMap);
      lastMergedOrdersMemory = merged;
      lastOrdersFetchAt = Date.now();
      if (orderData.stream) {
        productsService.recordStreamVisit(orderData.stream).catch(() => null);
      }
      emitCrossTabSyncSignal();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('orders:updated'));
        window.dispatchEvent(new CustomEvent('streams:updated'));
      }
      return merged.find((o) => String(o.id ?? o.pk) === String(id)) || { ...created, ...initialFields };
    }
    return created;
  },

  // Buyurtmalar ro'yxatini olish (query params: status, product, stream, search, from_date, to_date)
  getOrders: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    const now = Date.now();
    if (lastMergedOrdersMemory && now - lastOrdersFetchAt < 1500) {
      return filterOrdersList(lastMergedOrdersMemory, cleanParams);
    }

    if (!inFlightOrdersPromise) {
      inFlightOrdersPromise = (async () => {
        const productsMap = await ensureProductsMap();
        try {
          const response = await api.get('/api/orders/orders/');
          const rawList = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.results)
            ? response.data.results
            : [];
          const mergedAll = mergeOrdersIntoCache(rawList, productsMap);
          lastMergedOrdersMemory = mergedAll;
          lastOrdersFetchAt = Date.now();
          return mergedAll;
        } catch {
          try {
            const pubRes = await publicApi.get('/api/orders/orders/');
            const pubList = Array.isArray(pubRes.data)
              ? pubRes.data
              : Array.isArray(pubRes.data?.results)
              ? pubRes.data.results
              : [];
            const mergedAll = mergeOrdersIntoCache(pubList, productsMap);
            lastMergedOrdersMemory = mergedAll;
            lastOrdersFetchAt = Date.now();
            return mergedAll;
          } catch {
            const cached = mergeOrdersIntoCache([], productsMap);
            lastMergedOrdersMemory = cached;
            lastOrdersFetchAt = Date.now();
            return cached;
          }
        } finally {
          inFlightOrdersPromise = null;
        }
      })();
    }

    const allOrders = await inFlightOrdersPromise;
    return filterOrdersList(allOrders, cleanParams);
  },

  // Dashboard statistikasi va moliyaviy balanslar (GET /api/orders/dashboard/?from_date=...&to_date=...)
  getDashboardStats: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        cleanParams[k] = v;
      }
    });

    const orders = await ordersService.getOrders(cleanParams).catch(() => []);
    return computeStatsAndFinancesFromOrders(orders);
  },

  // Buyurtma holatini yoki kuryerini o'zgartirish (PATCH)
  updateOrder: async (id, data) => {
    const currentUsername = getAuthItem('username');
    const currentRole = getAuthItem('user_role');

    const extraMeta = {
      ...data,
      ...(currentRole === 'operator' && currentUsername
        ? { operator_username: currentUsername }
        : {}),
      ...(currentRole === 'courier' && currentUsername
        ? { courier_username: currentUsername }
        : {}),
      updated_at: new Date().toISOString(),
    };

    // 1. Avvalo override xotirasiga yozamiz (kuryer yoki operator o'zgartirgan status hech qachon yo'qolmasligi uchun)
    saveOrderOverride(id, extraMeta);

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

    let updatedData = null;

    if (Object.keys(backendPayload).length > 0) {
      try {
        const response = await api.patch(`/api/orders/orders/${id}/`, backendPayload);
        updatedData = response.data;
      } catch (err) {
        // Agar kuryer ID backendda topilmasa (400) va status berilgan bo'lsa, faqat statusni o'zini PATCH qilamiz
        if (err.response?.status === 400 && backendPayload.courier && backendPayload.status) {
          try {
            const retryRes = await api.patch(`/api/orders/orders/${id}/`, {
              status: backendPayload.status,
            });
            updatedData = retryRes.data;
          } catch {
            // ignore
          }
        }

        // Agar kuryer yoki ikkinchi operator tokeni bilan PATCH ruxsati bo'lmasa (401/403/404),
        // Superadmin bridge tokeni orqali backend bazani ham yangilashga urinamiz
        if (!updatedData) {
          const bridgeToken = getBridgeAccessToken();
          if (bridgeToken) {
            try {
              const bridgeRes = await publicApi.patch(
                `/api/orders/orders/${id}/`,
                backendPayload.status ? { status: backendPayload.status } : backendPayload,
                {
                  headers: { Authorization: `Bearer ${bridgeToken}` },
                }
              );
              updatedData = bridgeRes.data;
            } catch {
              // Bridge orqali ham imkoni bo'lmasa local cache/override orqali ishlaydi
            }
          }
        }

        if (!updatedData) {
          const status = err.response?.status;
          if (
            getAuthItem('is_approved_local_session') === 'true' ||
            status === 400 ||
            status === 401 ||
            status === 403 ||
            status === 404
          ) {
            const cached = getOrdersCache();
            const existing =
              cached.find((o) => String(o.id ?? o.pk) === String(id)) || { id };
            updatedData = {
              ...existing,
              ...extraMeta,
            };
          } else {
            throw err;
          }
        }
      }
    } else {
      const cached = getOrdersCache();
      const existing = cached.find((o) => String(o.id ?? o.pk) === String(id)) || { id };
      updatedData = {
        ...existing,
        ...extraMeta,
      };
    }

    const productsMap = getCachedProductsMap();
    const enriched = {
      ...(updatedData || { id }),
      ...extraMeta,
    };
    const mergedAll = mergeOrdersIntoCache([enriched], productsMap);
    lastMergedOrdersMemory = mergedAll;
    lastOrdersFetchAt = Date.now();
    emitCrossTabSyncSignal();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('orders:updated'));
    }

    return mergedAll.find((o) => String(o.id ?? o.pk) === String(id)) || enriched;
  },

  // Holatlar tarixi (Audit)
  getOrderHistory: async () => {
    try {
      const response = await api.get('/api/orders/history/');
      return response.data;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        return [];
      }
      throw err;
    }
  },
};
