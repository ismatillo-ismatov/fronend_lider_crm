import axios from 'axios';

// 1. Ochiq API'lar uchun instansiya (Vitrina: Mahsulotlar va Kategoriyalar)
// Token talab qilinmaydi va eskirgan tokenlar tufayli 401 xatolik bermaydi.
export const publicApi = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. Yopiq API'lar uchun instansiya (CRM, Buyurtmalar, Statuslar)
const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// So'rov yuborilganda JWT tokenni qo'shish
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Agar token eskirgan yoki yaroqsiz bo'lsa (401 xatolik)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Avtorizatsiya muddati tugagan. Eskirgan token tozalanmoqda...');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('username');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
