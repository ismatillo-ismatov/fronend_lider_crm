import api, { publicApi } from './api.js';
import {
  getAllRoleSessions,
  getAuthItem,
  getBridgeAccessToken,
  isJwtExpired,
} from '../utils/authStorage.js';

const ENDPOINTS = [
  '/api/users/payments/',
  '/api/users/payouts/',
  '/api/payments/',
  '/api/payouts/',
];

const LOCAL_PAYMENTS_KEY = 'lider_crm_payment_requests_registry';

try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LOCAL_PAYMENTS_KEY);
  }
} catch {
  // ignore storage errors
}

let paymentsBroadcastChannel = null;

function getPaymentsBroadcastChannel() {
  if (paymentsBroadcastChannel) return paymentsBroadcastChannel;
  try {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      paymentsBroadcastChannel = new BroadcastChannel('lider_crm_payments_channel');
      paymentsBroadcastChannel.onmessage = () => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('payments:updated'));
        }
      };
    }
  } catch {
    // ignore
  }
  return paymentsBroadcastChannel;
}

getPaymentsBroadcastChannel();

export function emitPaymentsUpdatedSignal() {
  try {
    const ch = getPaymentsBroadcastChannel();
    if (ch) {
      ch.postMessage({ type: 'payments:updated', ts: Date.now() });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('payments:updated'));
    }
  } catch {
    // ignore
  }
}

let resolvedEndpoint = null;

function extractPaymentArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.payments)) return data.payments;
  if (Array.isArray(data?.payment_requests)) return data.payment_requests;
  if (Array.isArray(data?.data)) return data.data;
  return null;
}

async function callWithFallback(method, pathSuffix = '', data = null, config = {}) {
  const candidates = resolvedEndpoint
    ? [resolvedEndpoint, ...ENDPOINTS.filter((e) => e !== resolvedEndpoint)]
    : ENDPOINTS;
  let lastError = null;

  for (const base of candidates) {
    const url = `${base}${pathSuffix}`;
    try {
      const response =
        method === 'get'
          ? await api.get(url, config)
          : method === 'post'
          ? await api.post(url, data, config)
          : await api.patch(url, data, config);
      resolvedEndpoint = base;
      return response.data;
    } catch (err) {
      lastError = err;
      if (err.response?.status === 404) {
        continue;
      }
      throw err;
    }
  }
  throw lastError || new Error("To'lov so'rovlari endpointi topilmadi");
}

function isAdminViewContext() {
  const currentRole = getAuthItem('user_role');
  if (currentRole === 'admin') return true;
  if (typeof window !== 'undefined' && window.location) {
    const p = (window.location.pathname || '').toLowerCase();
    const h = (window.location.hash || '').toLowerCase();
    if (
      p.startsWith('/superadmin') ||
      p.startsWith('/superuser') ||
      p.startsWith('/admin') ||
      p.startsWith('/crm') ||
      p.startsWith('/panel') ||
      h.startsWith('#/superadmin') ||
      h.startsWith('#/admin')
    ) {
      return true;
    }
  }
  return false;
}

export const paymentsService = {
  // To'lov so'rovlari ro'yxatini backenddan olish (GET /api/users/payments/)
  getPaymentRequests: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    const data = await callWithFallback('get', '', null, { params: cleanParams });
    const primaryList = extractPaymentArray(data) || [];

    // Agar SuperAdmin panelida bo'lsak va backend superuser tokeni orqali faqat o'zining
    // so'rovlarini qaytargan bo'lsa (masalan createsuperuser da role='operator' qolib ketgan bo'lsa),
    // mavjud faol sessiya tokenlari orqali ham backenddan real so'rovlarni olib birlashtiramiz.
    if (!isAdminViewContext()) {
      return primaryList;
    }

    const byId = new Map();
    primaryList.forEach((item) => {
      if (item && typeof item === 'object') {
        const key = String(item.id ?? item.pk ?? '');
        if (key) byId.set(key, item);
      }
    });

    const endpoint = resolvedEndpoint || ENDPOINTS[0];
    const currentTabToken = getAuthItem('access_token');
    const bridgeToken = getBridgeAccessToken();
    const sessions = getAllRoleSessions();

    const extraCalls = [];

    if (
      bridgeToken &&
      bridgeToken !== currentTabToken &&
      !isJwtExpired(bridgeToken, 5)
    ) {
      extraCalls.push({ token: bridgeToken, role: 'admin', username: '' });
    }

    sessions.forEach((s) => {
      if (
        s.access_token &&
        s.access_token !== currentTabToken &&
        !isJwtExpired(s.access_token, 5)
      ) {
        extraCalls.push({
          token: s.access_token,
          role: s.user_role || '',
          username: s.username || '',
        });
      }
    });

    if (extraCalls.length > 0) {
      const results = await Promise.all(
        extraCalls.map((entry) =>
          publicApi
            .get(endpoint, {
              params: cleanParams,
              headers: { Authorization: `Bearer ${entry.token}` },
            })
            .then((res) => ({
              list: extractPaymentArray(res.data) || [],
              role: entry.role,
              username: entry.username,
            }))
            .catch(() => ({ list: [], role: entry.role, username: entry.username }))
        )
      );

      results.forEach(({ list, role, username }) => {
        list.forEach((item) => {
          if (!item || typeof item !== 'object') return;
          const key = String(item.id ?? item.pk ?? '');
          if (!key) return;
          const existing = byId.get(key);
          const enriched = {
            ...item,
            ...(existing || {}),
          };
          if (!enriched.user_role && role && role !== 'admin') {
            enriched.user_role = role;
          }
          if (!enriched.username && !enriched.user_username && username && role !== 'admin') {
            enriched.username = username;
          }
          byId.set(key, enriched);
        });
      });
    }

    return Array.from(byId.values()).sort(
      (a, b) => Number(b.id ?? b.pk ?? 0) - Number(a.id ?? a.pk ?? 0)
    );
  },

  // Yangi to'lov (16 xonali karta orqali pul yechish) so'rovi yaratish (POST /api/users/payments/)
  createPaymentRequest: async (payload) => {
    const res = await callWithFallback('post', '', payload);
    emitPaymentsUpdatedSignal();
    return res;
  },

  // Superadmin tomonidan to'lov holatini yangilash (PATCH /api/users/payments/{id}/)
  updatePaymentRequest: async (id, payload) => {
    const res = await callWithFallback('patch', `${id}/`, payload);
    emitPaymentsUpdatedSignal();
    return res;
  },
};
