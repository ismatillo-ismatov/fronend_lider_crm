import api from './api';

const ENDPOINTS = [
  '/api/users/payments/',
  '/api/users/payouts/',
  '/api/payments/',
  '/api/payouts/',
];

let resolvedEndpoint = null;

async function callWithFallback(method, pathSuffix = '', data = null, config = {}) {
  const candidates = resolvedEndpoint ? [resolvedEndpoint, ...ENDPOINTS.filter((e) => e !== resolvedEndpoint)] : ENDPOINTS;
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
      // If 404 (endpoint path doesn't exist), try next candidate
      if (err.response?.status === 404) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export const paymentsService = {
  // To'lov so'rovlari ro'yxatini olish (?status=pending&role=affiliate)
  getPaymentRequests: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });
    return callWithFallback('get', '', null, { params: cleanParams });
  },

  // Yangi to'lov (karta orqali pul yechish) so'rovi yaratish
  // Namuna: { card_number: '8600123456789012', card_holder: 'ALISHER NAVOIY', amount: 150 }
  createPaymentRequest: async (payload) => {
    return callWithFallback('post', '', payload);
  },

  // Superadmin tomonidan to'lov holatini yangilash (PATCH)
  // Namuna: { status: 'paid', admin_comment: "To'lab berildi" }
  updatePaymentRequest: async (id, payload) => {
    return callWithFallback('patch', `${id}/`, payload);
  },
};
