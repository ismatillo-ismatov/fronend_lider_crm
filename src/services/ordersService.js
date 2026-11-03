import api, { publicApi } from './api.js';
import { getAuthItem } from '../utils/authStorage.js';

export const ordersService = {
  // Yangi buyurtma yaratish (Ochiq yoki avtorizatsiyalangan)
  // Namuna: { customer_name, customer_phone, product, stream, price, status }
  createOrder: async (orderData) => {
    const token = getAuthItem('access_token');
    const isRealJwt = token && !token.startsWith('approved_local_token_');
    const client = isRealJwt ? api : publicApi;
    const response = await client.post('/api/orders/orders/', orderData);
    return response.data;
  },

  // Buyurtmalar ro'yxatini olish (query params: status, product, stream, search, from_date, to_date)
  getOrders: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });
    try {
      const response = await api.get('/api/orders/orders/', { params: cleanParams });
      return response.data;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        return [];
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
    try {
      const response = await api.get('/api/orders/dashboard/', { params: cleanParams });
      return response.data;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        return {
          statistics: {
            total_orders: 0,
            new_orders: 0,
            accepted_orders: 0,
            ready_orders: 0,
            delivering_orders: 0,
            delivered_orders: 0,
            later_orders: 0,
            hold_orders: 0,
            calback_orders: 0,
            callback_orders: 0,
            archived_orders: 0,
            returned_orders: 0,
            canceled_orders: 0,
          },
          finances: {
            main_balance: 0,
            hold_balance: 0,
            paid_amount: 0,
            pending_payouts: 0,
          },
        };
      }
      throw err;
    }
  },

  // Buyurtma holatini yoki kuryerini o'zgartirish (PATCH)
  updateOrder: async (id, data) => {
    const response = await api.patch(`/api/orders/orders/${id}/`, data);
    return response.data;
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
