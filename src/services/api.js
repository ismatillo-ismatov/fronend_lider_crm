import axios from 'axios';
import {
  clearAllAuthStorage,
  getAuthItem,
  getBridgeAccessToken,
  getBridgeRefreshToken,
  getBridgeSessionCredentials,
  getSessionCredentials,
  isJwtExpired,
  updateTabTokens,
} from '../utils/authStorage.js';

// 1. Ochiq API'lar uchun instansiya (Vitrina: Mahsulotlar va Kategoriyalar)
export const publicApi = axios.create({
  baseURL: '',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. Yopiq API'lar uchun instansiya (CRM, Buyurtmalar, Foydalanuvchilar, Statuslar)
const api = axios.create({
  baseURL: '',
  timeout: 8000,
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
    url.includes('/api/users/token/refresh/') ||
    url.includes('/api/users/login/') ||
    url.includes('/api/users/register/') ||
    url.includes('/api/register/') ||
    url.includes('/api/auth/register/')
  );
}

let refreshPromise = null;
let lastRefreshSuccessAt = 0;
let lastRefreshFailAt = 0;

async function performTokenRefresh() {
  const now = Date.now();
  if (now - lastRefreshSuccessAt < 8000) {
    const existing = getAuthItem('access_token') || getBridgeAccessToken();
    if (existing && !isJwtExpired(existing, 2)) return existing;
  }
  if (now - lastRefreshFailAt < 10000) {
    throw new Error('Refresh cooldown active');
  }

  const isAdminSession = !getAuthItem('user_role') || getAuthItem('user_role') === 'admin';
  const refresh =
    getAuthItem('refresh_token') || (isAdminSession ? getBridgeRefreshToken() : null);
  let lastError = null;

  // 1-qadam: Refresh token yaroqli bo'lsa /api/token/refresh/, /api/users/token/refresh/ yoki /api/resresh/ orqali yangilash
  if (refresh && !isJwtExpired(refresh, 2)) {
    for (const refreshUrl of [
      '/api/token/refresh/',
      '/api/users/token/refresh/',
      '/api/resresh/',
    ]) {
      try {
        const res = await publicApi.post(refreshUrl, { refresh });
        if (res.data?.access) {
          lastRefreshSuccessAt = Date.now();
          updateTabTokens({
            accessToken: res.data.access,
            refreshToken: res.data.refresh,
            isLocal: false,
          });
          if (typeof window !== 'undefined') {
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
      }
    }
  }

  // 2-qadam: Aktiv yoki bridge sessiya ma'lumotlari orqali yangi JWT juftligini olish
  const creds =
    getSessionCredentials() || (isAdminSession ? getBridgeSessionCredentials() : null);
  if (creds?.u && creds?.p) {
    try {
      const res = await publicApi.post('/api/token/', {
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
        lastRefreshSuccessAt = Date.now();
        updateTabTokens({
          accessToken: newAccess,
          refreshToken: newRefresh,
          isLocal: false,
        });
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
    }
  }

  lastRefreshFailAt = Date.now();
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

    let token = getAuthItem('access_token');
    const bridgeToken = getBridgeAccessToken();
    const isUsersAdminEndpoint =
      reqUrl.includes('/api/users/') &&
      (reqUrl.includes('/approve/') ||
        reqUrl.includes('/reject/') ||
        typeof window !== 'undefined' &&
          window.location.pathname.toLowerCase().startsWith('/superadmin'));

    if (
      isUsersAdminEndpoint &&
      getAuthItem('user_role') !== 'admin' &&
      bridgeToken &&
      !isJwtExpired(bridgeToken, 5)
    ) {
      token = bridgeToken;
    } else if (!token && bridgeToken && !isJwtExpired(bridgeToken, 5)) {
      token = bridgeToken;
    }

    if (
      token &&
      !token.startsWith('approved_local_token_') &&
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

// Agar token eskirgan bo'lsa (401 xatolik), qayta yangilab yuborish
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

    const status = error.response?.status;
    const isPaymentEndpoint =
      reqUrl.includes('/payments/') || reqUrl.includes('/payouts/');

    if (
      status === 403 &&
      !isPaymentEndpoint &&
      originalRequest &&
      !originalRequest._retriedWithAdminBridge
    ) {
      const sentToken = getSentBearerToken(originalRequest);
      const bridgeToken = getBridgeAccessToken();
      if (
        bridgeToken &&
        bridgeToken !== sentToken &&
        !isJwtExpired(bridgeToken, 5)
      ) {
        originalRequest._retriedWithAdminBridge = true;
        setAuthHeader(originalRequest, bridgeToken);
        return api(originalRequest);
      }
    }

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      const sentToken = getSentBearerToken(originalRequest);
      const currentStored = getAuthItem('access_token') || getBridgeAccessToken();

      if (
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
        clearAllAuthStorage();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('auth:unauthorized'));
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
