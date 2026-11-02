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

let refreshPromise = null;

async function performTokenRefresh(refresh) {
  const endpoints = ['/api/resresh/', '/api/token/refresh/'];
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await publicApi.post(url, { refresh });
      if (res.data?.access) {
        localStorage.setItem('access_token', res.data.access);
        localStorage.setItem('backend_bridge_access_token', res.data.access);
        if (res.data?.refresh) {
          localStorage.setItem('refresh_token', res.data.refresh);
          localStorage.setItem('backend_bridge_refresh_token', res.data.refresh);
        }
        return res.data.access;
      }
    } catch (err) {
      lastError = err;
      if (err.response?.status === 404 || err.response?.status === 405) {
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Refresh failed');
}

// Agar token eskirgan yoki yaroqsiz bo'lsa (401 xatolik)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';

    // Login, refresh yoki profil tekshirish so'rovlaridagi 401 da sessiyani o'chirmaymiz
    if (
      reqUrl.includes('/api/token/') ||
      reqUrl.includes('/api/resresh/') ||
      reqUrl.includes('/api/users/login/') ||
      reqUrl.includes('/api/users/me/') ||
      reqUrl.includes('/api/users/profile/')
    ) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;
      const refresh =
        localStorage.getItem('refresh_token') ||
        localStorage.getItem('backend_bridge_refresh_token');

      if (refresh) {
        try {
          if (!refreshPromise) {
            refreshPromise = performTokenRefresh(refresh).finally(() => {
              refreshPromise = null;
            });
          }
          const newAccess = await refreshPromise;
          if (newAccess) {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
            return api(originalRequest);
          }
        } catch {
          // Refresh token ham eskirgan bo'lsa davom etamiz
        }
      }

      // Agar foydalanuvchi tizimga kirgan bo'lsa (yoki lokal sessiya bo'lsa),
      // brauzer refresh qilinganda foydalanuvchini logindan chiqarib yubormaymiz
      if (
        localStorage.getItem('is_approved_local_session') === 'true' ||
        (localStorage.getItem('access_token') && localStorage.getItem('username'))
      ) {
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
