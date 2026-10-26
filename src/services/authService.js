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

function inferRoleFromUsername(username = '') {
  const lower = username.toLowerCase();
  if (lower.includes('courier') || lower.includes('kuryer')) return 'courier';
  if (lower.includes('operator') || lower.includes('oprator')) return 'operator';
  if (
    lower.includes('affiliate') ||
    lower.includes('target') ||
    lower.includes('reklama')
  ) {
    return 'affiliate';
  }
  if (lower.includes('admin') || lower.includes('super')) return 'admin';
  return null;
}

export function getRouteForRole(role) {
  const normalized = String(role || '').toLowerCase();
  if (normalized === 'admin' || normalized === 'superadmin') {
    return '/superadmin';
  }
  if (normalized === 'affiliate') {
    return '/targetolog';
  }
  if (normalized === 'operator' || normalized === 'oprator') {
    return '/operator';
  }
  if (normalized === 'courier') {
    return '/courier';
  }
  return '/superadmin';
}

export function extractAuthErrorMessage(err, username = '') {
  const localUser = usersService.findLocalUserByUsername(username);
  const data = err?.response?.data;

  // Backenddan kelgan xabar matnini tekshiramiz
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

  // Agar foydalanuvchi ro'yxatdan o'tgan va holati pending/rejected bo'lsa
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
        'Hisobingiz hali Superadmin tomonidan tasdiqlanmagan! Admin tasdiqlagandan so\'ng login qilishingiz mumkin.'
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

export const authService = {
  // Foydalanuvchi tizimga kirishi (JWT Token olish)
  login: async (username, password) => {
    const localUser = usersService.findLocalUserByUsername(username);

    let response;
    try {
      response = await api.post('/api/token/', { username, password });
    } catch (err) {
      const msg = extractAuthErrorMessage(err, username);
      const enhancedErr = new Error(msg);
      enhancedErr.response = err.response;
      enhancedErr.customMessage = msg;
      throw enhancedErr;
    }

    const data = response.data || {};

    // Agar backend token qaytarsa-yu, lekin approval_status pending yoki rejected bo'lsa
    const approvalStatus =
      data.approval_status ||
      data.user?.approval_status ||
      localUser?.approval_status;

    if (approvalStatus === 'pending' || data.is_active === false) {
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

    // Rolni aniqlash
    const jwtClaims = data.access ? decodeJwtPayload(data.access) : null;
    let resolvedRole =
      data.role ||
      data.user?.role ||
      jwtClaims?.role ||
      (jwtClaims?.is_superuser ? 'admin' : null) ||
      localUser?.role;

    if (data.access) {
      localStorage.setItem('access_token', data.access);
      if (data.refresh) {
        localStorage.setItem('refresh_token', data.refresh);
      }
      localStorage.setItem('username', username);
    }

    // Agar token ichida role bo'lmasa, /api/users/me/ dan tekshirib ko'ramiz
    if (!resolvedRole && data.access) {
      for (const meUrl of ['/api/users/me/', '/api/users/profile/']) {
        try {
          const meRes = await api.get(meUrl);
          if (meRes.data?.role) {
            resolvedRole = meRes.data.role;
            break;
          }
        } catch {
          // ignore 404
        }
      }
    }

    if (!resolvedRole) {
      resolvedRole = inferRoleFromUsername(username) || 'admin';
    }

    localStorage.setItem('user_role', resolvedRole);

    return {
      ...data,
      username,
      role: resolvedRole,
    };
  },

  // Ro'yxatdan o'tish (foydalanuvchini tizimga kiritmasdan pending holatda adminga yuboradi)
  register: async (payload) => {
    return usersService.register(payload);
  },

  // Tizimdan chiqish
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
    localStorage.removeItem('user_role');
  },

  // Tokenni yangilash
  refreshToken: async () => {
    const refresh = localStorage.getItem('refresh_token');
    if (!refresh) throw new Error('Refresh token topilmadi');
    const response = await api.post('/api/resresh/', { refresh });
    if (response.data?.access) {
      localStorage.setItem('access_token', response.data.access);
    }
    return response.data;
  },

  // Saqlangan foydalanuvchi
  getStoredUser: () => {
    const token = localStorage.getItem('access_token');
    const username = localStorage.getItem('username');
    const role =
      localStorage.getItem('user_role') ||
      usersService.findLocalUserByUsername(username)?.role ||
      inferRoleFromUsername(username) ||
      'admin';
    if (token && username) {
      return { username, token, role };
    }
    return null;
  },
};
