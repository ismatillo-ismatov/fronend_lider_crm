import axios from 'axios';
import {
  getSessionCredentials,
  isJwtExpired,
} from '../utils/authStorage.js';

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

function setAuthHeader(config, token) {
  if (!config || !token) return;
  if (config.headers && typeof config.headers.set === 'function') {
    config.headers.set('Authorization', `Bearer ${token}`);
  } else {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
}

function getSentBearerToken(config) {
  const raw =
    config?.headers?.get?.('Authorization') ||
    config?.headers?.Authorization ||
    config?.headers?.authorization ||
    '';
  if (typeof raw === 'string' && raw.startsWith('Bearer ')) {
    return raw.slice(7).trim();
  }
  return '';
}

function isAuthBypassUrl(url = '') {
  return (
    url.includes('/api/token/') ||
    url.includes('/api/resresh/') ||
    url.includes('/api/users/login/') ||
    url.includes('/api/users/register/') ||
    url.includes('/api/register/') ||
    url.includes('/api/auth/register/')
  );
}

let refreshPromise = null;

async function performTokenRefresh() {
  const isLocal = localStorage.getItem('is_approved_local_session') === 'true';
  const refresh =
    localStorage.getItem('refresh_token') ||
    localStorage.getItem('backend_bridge_refresh_token');

  let lastError = null;

  // 1-qadam: Refresh token yaroqli bo'lsa /api/resresh/ orqali yangilash
  if (refresh && !isJwtExpired(refresh, 2)) {
    const refreshEndpoints = ['/api/resresh/', '/api/token/refresh/'];
    for (const url of refreshEndpoints) {
      try {
        const res = await publicApi.post(url, { refresh });
        if (res.data?.access) {
          if (!isLocal) {
            localStorage.setItem('access_token', res.data.access);
          }
          localStorage.setItem('backend_bridge_access_token', res.data.access);
          if (res.data?.refresh) {
            if (!isLocal) {
              localStorage.setItem('refresh_token', res.data.refresh);
            }
            localStorage.setItem('backend_bridge_refresh_token', res.data.refresh);
          }
          if (typeof window !== 'undefined' && !isLocal) {
            window.dispatchEvent(
              new CustomEvent('auth:token-refreshed', {
                detail: { access: res.data.access },
              })
            );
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
  }

  // 2-qadam: Agar backendning qisqa muddatli refresh tokeni ham eskirgan bo'lsa,
  // aktiv sessiya ma'lumotlari orqali orqa fonda jim (silent) yangi JWT juftligini olamiz
  if (!isLocal) {
    const creds = getSessionCredentials();
    const activeUsername = localStorage.getItem('username');
    if (
      creds?.u &&
      creds?.p &&
      (!activeUsername || creds.u.toLowerCase() === activeUsername.toLowerCase())
    ) {
      const loginEndpoints = ['/api/token/', '/api/users/login/'];
      for (const loginUrl of loginEndpoints) {
        try {
          const res = await publicApi.post(loginUrl, {
            username: creds.u,
            password: creds.p,
          });
          const data = res.data || {};
          const newAccess =
            data.access ||
            data.token ||
            data.access_token ||
            data.tokens?.access;
          const newRefresh =
            data.refresh ||
            data.refresh_token ||
            data.tokens?.refresh;

          if (newAccess) {
            localStorage.setItem('access_token', newAccess);
            localStorage.setItem('backend_bridge_access_token', newAccess);
            if (newRefresh) {
              localStorage.setItem('refresh_token', newRefresh);
              localStorage.setItem('backend_bridge_refresh_token', newRefresh);
            }
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('auth:token-refreshed', {
                  detail: { access: newAccess },
                })
              );
            }
            return newAccess;
          }
        } catch (err) {
          lastError = err;
          if (err.response?.status === 404 || err.response?.status === 405) {
            continue;
          }
          break;
        }
      }
    }
  }

  throw lastError || new Error('Refresh failed');
}

export function ensureFreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// So'rov yuborilishidan oldin JWT tokenni tekshirish, kerak bo'lsa oldindan yangilash va qo'shish
api.interceptors.request.use(
  async (config) => {
    const reqUrl = config?.url || '';
    if (isAuthBypassUrl(reqUrl)) {
      return config;
    }

    let token = localStorage.getItem('access_token');
    const bridgeToken = localStorage.getItem('backend_bridge_access_token');
    const isLocal =
      localStorage.getItem('is_approved_local_session') === 'true' ||
      (token && token.startsWith('approved_local_token_'));

    if (isLocal) {
      token = bridgeToken && !isJwtExpired(bridgeToken, 5) ? bridgeToken : null;
    } else if (
      token &&
      !token.startsWith('session_') &&
      isJwtExpired(token, 15)
    ) {
      try {
        const freshToken = await ensureFreshAccessToken();
        if (freshToken) {
          token = freshToken;
        }
      } catch {
        // Agar yangilab bo'lmasa mavjud token bilan davom etamiz
      }
    }

    if (
      token &&
      !token.startsWith('approved_local_token_') &&
      !token.startsWith('session_')
    ) {
      setAuthHeader(config, token);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Agar token eskirgan bo'lsa (401 xatolik), sessiyani o'chirmasdan qayta yangilab yuborish
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';

    if (
      isAuthBypassUrl(reqUrl) ||
      reqUrl.includes('/api/users/me/') ||
      reqUrl.includes('/api/users/profile/')
    ) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      // Agar parallel so'rov allaqachon tokenni yangilab ulgurgan bo'lsa, darhol o'shani ishlatamiz
      const sentToken = getSentBearerToken(originalRequest);
      const currentStored = localStorage.getItem('access_token');
      const isLocal = localStorage.getItem('is_approved_local_session') === 'true';

      if (
        !isLocal &&
        currentStored &&
        !currentStored.startsWith('approved_local_token_') &&
        !currentStored.startsWith('session_') &&
        currentStored !== sentToken &&
        !isJwtExpired(currentStored, 5)
      ) {
        setAuthHeader(originalRequest, currentStored);
        return api(originalRequest);
      }

      try {
        const newAccess = await ensureFreshAccessToken();
        if (newAccess) {
          setAuthHeader(originalRequest, newAccess);
          return api(originalRequest);
        }
      } catch {
        // Refresh va silent re-auth ham ishlamagan taqdirda ham foydalanuvchini logindan chiqarib yubormaymiz!
        // Faqat foydalanuvchi o'zi "Chiqish (Logout)" tugmasini bosgandagina sessiya tozalanadi.
      }
    }

    return Promise.reject(error);
  }
);

export default api;
