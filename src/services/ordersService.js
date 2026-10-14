import api from './api';

export const ordersService = {
  // Yangi buyurtma yaratish
  // Namuna: { customer_name, customer_phone, product, price, status }
  createOrder: async (orderData) => {
    const response = await api.post('/api/orders/orders/', orderData);
    return response.data;
  },

  // Buyurtmalar ro'yxatini olish (JWT Token talab qilinadi)
  getOrders: async () => {
    const response = await api.get('/api/orders/orders/');
    return response.data;
  },

  // Dashboard statistikasi va moliyaviy balanslar (GET /api/orders/dashboard/)
  getDashboardStats: async () => {
    const response = await api.get('/api/orders/dashboard/');
    return response.data;
  },

  // Buyurtma holatini yoki kuryerini o'zgartirish (PATCH)
  // Namuna: { status: 'ready', courier: 3 }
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
