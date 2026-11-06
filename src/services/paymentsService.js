import api from './api.js';
import { getAuthItem } from '../utils/authStorage.js';

const ENDPOINTS = [
  '/api/users/payments/',
  '/api/users/payouts/',
  '/api/payments/',
  '/api/payouts/',
];

const LOCAL_PAYMENTS_KEY = 'lider_crm_payment_requests_registry';

let resolvedEndpoint = null;
let backendPaymentsUnsupported = false;

function readLocalPayments() {
  try {
    const raw = localStorage.getItem(LOCAL_PAYMENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPayments(list) {
  try {
    localStorage.setItem(LOCAL_PAYMENTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

async function callWithFallback(method, pathSuffix = '', data = null, config = {}) {
  if (backendPaymentsUnsupported) {
    const notFoundErr = new Error('Payments endpoint not supported');
    notFoundErr.response = { status: 404 };
    throw notFoundErr;
  }

  const candidates = resolvedEndpoint
    ? [resolvedEndpoint, ...ENDPOINTS.filter((e) => e !== resolvedEndpoint)]
    : ENDPOINTS;
  let lastError = null;
  let all404 = true;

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
      all404 = false;
      throw err;
    }
  }
  if (all404) {
    backendPaymentsUnsupported = true;
  }
  throw lastError;
}

export const paymentsService = {
  // To'lov so'rovlari ro'yxatini olish (GET /api/users/payments/)
  getPaymentRequests: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    try {
      const data = await callWithFallback('get', '', null, { params: cleanParams });
      const backendList = Array.isArray(data) ? data : data?.results || [];
      return backendList;
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 401) {
        const currentUsername = (getAuthItem('username') || '').toLowerCase();
        const currentRole = (getAuthItem('user_role') || 'affiliate').toLowerCase();
        let list = readLocalPayments();

        if (currentRole !== 'admin' && currentUsername) {
          list = list.filter((item) => (item.username || '').toLowerCase() === currentUsername);
        }
        if (cleanParams.status) {
          list = list.filter((item) => item.status === cleanParams.status);
        }
        if (cleanParams.role) {
          list = list.filter((item) => item.role === cleanParams.role);
        }
        return list;
      }
      throw err;
    }
  },

  // Yangi to'lov (16 xonali karta orqali pul yechish) so'rovi yaratish (POST /api/users/payments/)
  // Namuna: { card_number: '8600123456789012', card_holder: 'ALISHER NAVOIY', amount: 150 }
  createPaymentRequest: async (payload) => {
    try {
      return await callWithFallback('post', '', payload);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 401) {
        const all = readLocalPayments();
        const nextId = all.reduce((max, item) => Math.max(max, Number(item.id) || 0), 1000) + 1;
        const created = {
          id: nextId,
          username: getAuthItem('username') || 'targetolog',
          role: getAuthItem('user_role') || 'affiliate',
          card_number: String(payload.card_number || '').replace(/\D/g, ''),
          card_holder: payload.card_holder || '',
          amount: Number(payload.amount) || 0,
          status: 'pending',
          admin_comment: '',
          created_at: new Date().toISOString(),
        };
        writeLocalPayments([created, ...all]);
        return created;
      }
      throw err;
    }
  },

  // Superadmin tomonidan to'lov holatini yangilash (PATCH /api/users/payments/{id}/)
  updatePaymentRequest: async (id, payload) => {
    try {
      return await callWithFallback('patch', `${id}/`, payload);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 401) {
        const all = readLocalPayments();
        const idx = all.findIndex((item) => String(item.id) === String(id));
        if (idx >= 0) {
          all[idx] = {
            ...all[idx],
            ...payload,
            updated_at: new Date().toISOString(),
          };
          writeLocalPayments(all);
          return all[idx];
        }
      }
      throw err;
    }
  },
};
