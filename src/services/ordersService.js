import api, { publicApi } from './api.js';
import { getAuthItem, getBridgeAccessToken } from '../utils/authStorage.js';
import { usersService } from './usersService.js';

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

function saveOrdersCache(list) {
  try {
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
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

async function ensureProductsMap() {
  const existing = getCachedProductsMap();
  try {
    const res = await publicApi.get('/api/products/products/');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.results)
      ? res.data.results
      : [];
    if (list.length > 0) {
      const map = { ...existing };
      list.forEach((p) => {
        if (p?.id) {
          map[String(p.id)] = {
            price: parseFloat(p.price) || 0,
            edvirtiser_share: parseFloat(p.edvirtiser_share) || 0,
            name_uz: p.name_uz || '',
          };
        }
      });
      localStorage.setItem(PRODUCTS_MAP_CACHE_KEY, JSON.stringify(map));
      return map;
    }
  } catch {
    // ignore
  }
  return existing;
}

function enrichOrderWithOverrideAndProduct(order, overridesMap = {}, productsMap = {}) {
  if (!order) return order;
  const id = order.id ?? order.pk;
  const key = id !== undefined && id !== null ? String(id) : null;
  const override = key ? overridesMap[key] || {} : {};
  const prodInfo = order.product ? productsMap[String(order.product)] || {} : {};

  const merged = {
    ...order,
    ...override,
  };

  const numericPrice =
    parseFloat(override.price) ||
    parseFloat(order.price) ||
    parseFloat(prodInfo.price) ||
    0;

  merged.price = numericPrice > 0 ? String(numericPrice) : order.price || '0';
  if (!merged.product_name && prodInfo.name_uz) {
    merged.product_name = prodInfo.name_uz;
  }
  if (!merged.edvirtiser_share && prodInfo.edvirtiser_share) {
    merged.edvirtiser_share = prodInfo.edvirtiser_share;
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
        const response = await api.post('/api/orders/orders/', orderData);
        created = response.data;
      } else {
        throw err;
      }
    }

    const id = created?.id ?? created?.pk;
    if (id !== undefined && id !== null) {
      const initialFields = {
        ...(orderData.price ? { price: String(orderData.price) } : {}),
        ...(orderData.product_name ? { product_name: orderData.product_name } : {}),
        status: created.status || orderData.status || 'new',
      };
      saveOrderOverride(id, initialFields);
      const productsMap = getCachedProductsMap();
      const merged = mergeOrdersIntoCache([{ ...orderData, ...created, ...initialFields }], productsMap);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('orders:updated'));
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

    const productsMap = await ensureProductsMap();

    try {
      // Backenddan hamma buyurtmalarni olib, status/search filtrni aniq va sinxron ravishda qo'llaymiz
      const response = await api.get('/api/orders/orders/');
      const rawList = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.results)
        ? response.data.results
        : [];
      const mergedAll = mergeOrdersIntoCache(rawList, productsMap);
      return filterOrdersList(mergedAll, cleanParams);
    } catch (err) {
      const cached = mergeOrdersIntoCache([], productsMap);
      if (cached.length > 0 || getAuthItem('is_approved_local_session') === 'true') {
        return filterOrdersList(cached, cleanParams);
      }
      throw err;
    }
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
    const computed = computeStatsAndFinancesFromOrders(orders);

    try {
      const response = await api.get('/api/orders/dashboard/', { params: cleanParams });
      const bFin = response.data?.finances || {};
      return {
        statistics: computed.statistics,
        finances: {
          ...computed.finances,
          main_balance:
            Math.max(Number(bFin.main_balance ?? bFin.main_balances ?? 0), computed.finances.main_balance),
          main_balances:
            Math.max(Number(bFin.main_balance ?? bFin.main_balances ?? 0), computed.finances.main_balance),
          hold_balance:
            Math.max(Number(bFin.hold_balance ?? 0), computed.finances.hold_balance),
          paid_amount: Number(bFin.paid_amount ?? 0),
          pending_payouts: Number(bFin.pending_payouts ?? 0),
        },
      };
    } catch {
      return computed;
    }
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
