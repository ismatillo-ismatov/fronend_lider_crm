import api from './api';

export const productsService = {
  // Kategoriyalar ro'yxatini olish
  getCategories: async () => {
    const response = await api.get('/api/products/categories/');
    return response.data;
  },

  // Bitta kategoriyani ID orqali olish
  getCategoryById: async (id) => {
    const response = await api.get(`/api/products/categories/${id}/`);
    return response.data;
  },

  // Mahsulotlar ro'yxatini olish
  getProducts: async () => {
    const response = await api.get('/api/products/products/');
    return response.data;
  },

  // Bitta mahsulotni ID orqali olish
  getProductById: async (id) => {
    const response = await api.get(`/api/products/products/${id}/`);
    return response.data;
  },
};
