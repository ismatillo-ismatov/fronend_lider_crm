import axios from 'axios';

// Vite proxy orqali /api ga yo'naltiriladi
const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// So'rov yuborilganda avtomatik ravishda JWT tokenni qo'shish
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

// Agar 401 Unauthorized xatolik kelsa (token eskirgan bo'lsa)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Agar token muddati tugagan bo'lsa
      console.warn('Avtorizatsiya xatosi: Token yaroqsiz yoki muddati tugagan.');
    }
    return Promise.reject(error);
  }
);

export default api;
