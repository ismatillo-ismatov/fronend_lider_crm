import { publicApi } from './api';

export const productsService = {
  // Kategoriyalar ro'yxatini olish (Ochiq API)
  getCategories: async () => {
    const response = await publicApi.get('/api/products/categories/');
    return response.data;
  },

  // Bitta kategoriyani ID orqali olish (Ochiq API)
  getCategoryById: async (id) => {
    const response = await publicApi.get(`/api/products/categories/${id}/`);
    return response.data;
  },

  // Mahsulotlar ro'yxatini olish (Ochiq API)
  getProducts: async () => {
    const response = await publicApi.get('/api/products/products/');
    return response.data;
  },

  // Bitta mahsulotni ID orqali olish (Ochiq API)
  getProductById: async (id) => {
    const response = await publicApi.get(`/api/products/products/${id}/`);
    return response.data;
  },
};
