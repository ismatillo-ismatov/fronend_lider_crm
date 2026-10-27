import axios from 'axios';

// 1. Ochiq API'lar uchun instansiya (Vitrina: Mahsulotlar va Kategoriyalar)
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
    let token = localStorage.getItem('access_token');
    const bridgeToken = localStorage.getItem('backend_bridge_access_token');

    // Agar lokal tasdiqlangan sessiya bo'lsa va haqiqiy backend bridge tokeni mavjud bo'lsa,
    // backend API so'rovlariga haqiqiy JWT tokenni biriktiramiz
    if ((!token || token.startsWith('approved_local_token_')) && bridgeToken) {
      token = bridgeToken;
    }

    if (token && !token.startsWith('approved_local_token_')) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Agar token eskirgan yoki yaroqsiz bo'lsa (401 xatolik)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';

    // Login (/api/token/) yoki refresh (/api/resresh/) so'rovlaridagi 401 da sessiyani o'chirmaymiz
    if (reqUrl.includes('/api/token/') || reqUrl.includes('/api/resresh/')) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;
      const refresh =
        localStorage.getItem('refresh_token') ||
        localStorage.getItem('backend_bridge_refresh_token');

      if (refresh) {
        try {
          const res = await publicApi.post('/api/resresh/', { refresh });
          if (res.data?.access) {
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('backend_bridge_access_token', res.data.access);
            originalRequest.headers.Authorization = `Bearer ${res.data.access}`;
            return api(originalRequest);
          }
        } catch {
          // Refresh token ham eskirgan bo'lsa davom etamiz
        }
      }

      // Agar Superadmin tomonidan tasdiqlangan foydalanuvchi sessiyasi bo'lsa,
      // uni tizimdan chiqarib yubormaymiz (login sahifasiga qaytarib yubormaymiz)
      if (localStorage.getItem('is_approved_local_session') === 'true') {
        return Promise.reject(error);
      }

      console.warn('Avtorizatsiya muddati tugagan. Eskirgan token tozalanmoqda...');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('username');
      localStorage.removeItem('user_role');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
