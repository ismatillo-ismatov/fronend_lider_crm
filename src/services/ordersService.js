import api, { publicApi } from './api';

export const ordersService = {
  // Yangi buyurtma yaratish (Ochiq yoki avtorizatsiyalangan)
  // Namuna: { customer_name, customer_phone, product, stream, price, status }
  createOrder: async (orderData) => {
    const token = localStorage.getItem('access_token');
    const client = token ? api : publicApi;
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
    const response = await api.get('/api/orders/orders/', { params: cleanParams });
    return response.data;
  },

  // Dashboard statistikasi va moliyaviy balanslar (GET /api/orders/dashboard/?from_date=...&to_date=...)
  getDashboardStats: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        cleanParams[k] = v;
      }
    });
    const response = await api.get('/api/orders/dashboard/', { params: cleanParams });
    return response.data;
  },

  // Buyurtma holatini yoki kuryerini o'zgartirish (PATCH)
  updateOrder: async (id, data) => {
    const response = await api.patch(`/api/orders/orders/${id}/`, data);
    return response.data;
  },

  // Holatlar tarixi (Audit)
  getOrderHistory: async () => {
    const response = await api.get('/api/orders/history/');
    return response.data;
  },
};
