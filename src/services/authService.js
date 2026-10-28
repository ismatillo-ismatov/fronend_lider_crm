import api from './api';
import { usersService } from './usersService';

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function normalizeRole(role, username = '') {
  const uname = String(username || '').trim().toLowerCase();
  const r = String(role || '').trim().toLowerCase();

  // Agar madina yoki operator hisobi bo'lsa va tasodifan admin bo'lib qolgan bo'lsa
  if (uname === 'madina' && (!r || r === 'admin' || r === 'superadmin')) {
    return 'operator';
  }

  if (r === 'oprator' || r === 'operator') return 'operator';
  if (r === 'courier' || r === 'kuryer') return 'courier';
  if (r === 'affiliate' || r === 'targetolog') return 'affiliate';
  if (r === 'admin' || r === 'superadmin') {
    return 'admin';
  }
  return null;
}

function inferRoleFromUsername(username) {
  const lower = String(username || '').trim().toLowerCase();
  if (!lower) return 'operator';
  if (lower === 'madina' || lower.includes('operator') || lower.includes('oprator')) {
    return 'operator';
  }
  if (lower.includes('courier') || lower.includes('kuryer')) return 'courier';
  if (
    lower.includes('affiliate') ||
    lower.includes('target') ||
    lower.includes('reklama')
  ) {
    return 'affiliate';
  }
  if (lower === 'admin' || lower === 'superadmin' || lower.startsWith('admin')) {
    return 'admin';
  }
  // Noma'lum oddiy userlarni xavfsizlik uchun aslo 'admin' qilmaymiz!
  return 'operator';
}

export function getRouteForRole(role, username = '') {
  const normalized = normalizeRole(role, username) || inferRoleFromUsername(username);
  if (normalized === 'admin') {
    return '/superadmin';
  }
  if (normalized === 'affiliate') {
    return '/targetolog';
  }
  if (normalized === 'courier') {
    return '/courier';
  }
  return '/operator';
}

export function extractAuthErrorMessage(err, username = '') {
  const localUser = usersService.findLocalUserByUsername(username);
  const data = err?.response?.data;

  let backendMsg = '';
  if (typeof data === 'string') {
    backendMsg = data;
  } else if (data && typeof data === 'object') {
    backendMsg =
      data.detail ||
      (Array.isArray(data.non_field_errors) ? data.non_field_errors[0] : data.non_field_errors) ||
      data.error ||
      data.message ||
      '';
  }

  if (localUser) {
    const status =
      localUser.approval_status || (localUser.is_active === false ? 'pending' : 'approved');
    if (
      status === 'pending' &&
      (!backendMsg ||
        backendMsg.includes('No active account') ||
        backendMsg.toLowerCase().includes('tasdiqlanmagan') ||
        backendMsg.toLowerCase().includes('pending'))
    ) {
      return (
        (backendMsg && !backendMsg.includes('No active account') ? backendMsg : null) ||
        "Hisobingiz hali Superadmin tomonidan tasdiqlanmagan! Admin tasdiqlagandan so'ng login qilishingiz mumkin."
      );
    }
    if (
      status === 'rejected' &&
      (!backendMsg ||
        backendMsg.includes('No active account') ||
        backendMsg.toLowerCase().includes('rad etilgan') ||
        backendMsg.toLowerCase().includes('rejected'))
    ) {
      return (
        (backendMsg && !backendMsg.includes('No active account') ? backendMsg : null) ||
        'Hisobingiz Superadmin tomonidan rad etilgan!'
      );
    }
  }

  if (backendMsg) {
    if (backendMsg === 'No active account found with the given credentials') {
      return "Login yoki parol noto'g'ri, yoki hisobingiz hali Superadmin tomonidan tasdiqlanmagan!";
    }
    return backendMsg;
  }

  if (err?.message) {
    return err.message;
  }

  return 'Serverga ulanishda xatolik yuz berdi';
}

const LOGIN_ENDPOINTS = ['/api/users/login/', '/api/token/'];

export const authService = {
  // Foydalanuvchi tizimga kirishi
  login: async (username, password) => {
    const cleanUsername = String(username || '').trim();
    const localUser = usersService.findLocalUserByUsername(cleanUsername);

    if (localUser) {
      const localStatus =
        localUser.approval_status || (localUser.is_active === false ? 'pending' : 'approved');

      if (localStatus === 'pending') {
        const pendingErr = new Error(
          "Hisobingiz hali Superadmin tomonidan tasdiqlanmagan! Admin tasdiqlagandan so'ng login qilishingiz mumkin."
        );
        pendingErr.customMessage = pendingErr.message;
        throw pendingErr;
      }

      if (localStatus === 'rejected') {
        const rejectedErr = new Error('Hisobingiz Superadmin tomonidan rad etilgan!');
        rejectedErr.customMessage = rejectedErr.message;
        throw rejectedErr;
      }
    }

    let response = null;
    let lastErr = null;

    for (const loginUrl of LOGIN_ENDPOINTS) {
      try {
        response = await api.post(loginUrl, { username: cleanUsername, password });
        break;
      } catch (err) {
        lastErr = err;
        if (err.response?.status === 404 || err.response?.status === 405) {
          continue;
        }
        break;
      }
    }

    if (!response) {
      if (localUser && localUser.approval_status === 'approved') {
        if (localUser.password && localUser.password !== password) {
          const passErr = new Error("Parol noto'g'ri kiritildi!");
          passErr.customMessage = passErr.message;
          throw passErr;
        }

        const bridgeAccess =
          localStorage.getItem('backend_bridge_access_token') ||
          `approved_local_token_${localUser.id || Date.now()}`;
        const resolvedRole =
          normalizeRole(localUser.role, cleanUsername) ||
          inferRoleFromUsername(cleanUsername);

        localStorage.setItem('access_token', bridgeAccess);
        localStorage.setItem('username', localUser.username || cleanUsername);
        localStorage.setItem('user_role', resolvedRole);
        localStorage.setItem('is_approved_local_session', 'true');

        return {
          access: bridgeAccess,
          username: localUser.username || cleanUsername,
          role: resolvedRole,
          approval_status: 'approved',
        };
      }

      const msg = extractAuthErrorMessage(lastErr, cleanUsername);
      const enhancedErr = new Error(msg);
      enhancedErr.response = lastErr?.response;
      enhancedErr.customMessage = msg;
      throw enhancedErr;
    }

    const data = response.data || {};

    const approvalStatus =
      localUser?.approval_status ||
      data.approval_status ||
      data.user?.approval_status;

    if (approvalStatus === 'pending' || (data.is_active === false && approvalStatus !== 'approved')) {
      const pendingErr = new Error(
        "Hisobingiz hali Superadmin tomonidan tasdiqlanmagan! Admin tasdiqlagandan so'ng login qilishingiz mumkin."
      );
      pendingErr.customMessage = pendingErr.message;
      throw pendingErr;
    }

    if (approvalStatus === 'rejected') {
      const rejectedErr = new Error('Hisobingiz Superadmin tomonidan rad etilgan!');
      rejectedErr.customMessage = rejectedErr.message;
      throw rejectedErr;
    }

    const jwtClaims = data.access ? decodeJwtPayload(data.access) : null;

    // DIQQAT: role maydoni is_superuser dan USTUVOR bo'lishi shart!
    let explicitRole =
      data.role ||
      data.user?.role ||
      jwtClaims?.role ||
      localUser?.role;

    let resolvedRole = normalizeRole(explicitRole, cleanUsername);

    if (data.access) {
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('backend_bridge_access_token', data.access);
      if (data.refresh) {
        localStorage.setItem('refresh_token', data.refresh);
        localStorage.setItem('backend_bridge_refresh_token', data.refresh);
      }
      localStorage.setItem('username', cleanUsername);
      localStorage.removeItem('is_approved_local_session');
    }

    // Agar token javobida role bo'lmasa, /api/users/me/ yoki /api/users/ dan tekshirib olamiz
    if (!resolvedRole && data.access) {
      for (const meUrl of ['/api/users/me/', '/api/users/profile/', '/api/users/']) {
        try {
          const meRes = await api.get(meUrl);
          if (meRes.data && !Array.isArray(meRes.data) && meRes.data.role) {
            resolvedRole = normalizeRole(meRes.data.role, cleanUsername);
            if (resolvedRole) break;
          } else {
            const list = Array.isArray(meRes.data)
              ? meRes.data
              : Array.isArray(meRes.data?.results)
              ? meRes.data.results
              : null;
            if (list) {
              const matched = list.find(
                (u) => u.username?.toLowerCase() === cleanUsername.toLowerCase()
              );
              if (matched?.role) {
                resolvedRole = normalizeRole(matched.role, cleanUsername);
                if (resolvedRole) break;
              }
            }
          }
        } catch {
          // ignore 404/403
        }
      }
    }

    if (!resolvedRole) {
      resolvedRole = inferRoleFromUsername(cleanUsername);
    }

    localStorage.setItem('user_role', resolvedRole);

    return {
      ...data,
      username: cleanUsername,
      role: resolvedRole,
    };
  },

  register: async (payload) => {
    return usersService.register(payload);
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
    localStorage.removeItem('user_role');
    localStorage.removeItem('is_approved_local_session');
  },

  refreshToken: async () => {
    const refresh =
      localStorage.getItem('refresh_token') ||
      localStorage.getItem('backend_bridge_refresh_token');
    if (!refresh) throw new Error('Refresh token topilmadi');
    const response = await api.post('/api/resresh/', { refresh });
    if (response.data?.access) {
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('backend_bridge_access_token', response.data.access);
    }
    return response.data;
  },

  getStoredUser: () => {
    const token = localStorage.getItem('access_token');
    const username = localStorage.getItem('username');
    if (!token || !username) {
      return null;
    }
    const rawRole =
      localStorage.getItem('user_role') ||
      usersService.findLocalUserByUsername(username)?.role;
    const role = normalizeRole(rawRole, username) || inferRoleFromUsername(username);
    if (role !== rawRole) {
      localStorage.setItem('user_role', role);
    }
    return { username, token, role };
  },
};
