import api from './api.js';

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

let resolvedEndpoint = null;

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

export const paymentsService = {
  // To'lov so'rovlari ro'yxatini backenddan olish (GET /api/users/payments/)
  getPaymentRequests: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    try {
      const data = await callWithFallback('get', '', null, { params: cleanParams });
      return Array.isArray(data) ? data : data?.results || [];
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 403 || status === 401) {
        return [];
      }
      throw err;
    }
  },

  // Yangi to'lov (16 xonali karta orqali pul yechish) so'rovi yaratish (POST /api/users/payments/)
  createPaymentRequest: async (payload) => {
    return await callWithFallback('post', '', payload);
  },

  // Superadmin tomonidan to'lov holatini yangilash (PATCH /api/users/payments/{id}/)
  updatePaymentRequest: async (id, payload) => {
    return await callWithFallback('patch', `${id}/`, payload);
  },
};
