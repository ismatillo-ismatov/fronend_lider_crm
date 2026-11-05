import api, { ensureFreshAccessToken, publicApi } from './api.js';
import { usersService } from './usersService.js';
import {
  clearAllAuthStorage,
  decodeJwtPayload,
  getAuthItem,
  saveTabSession,
  setAuthItem,
} from '../utils/authStorage.js';

export function normalizeRole(role, username = '', isSuperuser = false) {
  const uname = String(username || '').trim().toLowerCase();
  const r = String(role || '').trim().toLowerCase();

  // Agar madina hisobi bo'lsa har doim operator
  if (uname === 'madina') {
    return 'operator';
  }

  if (r === 'oprator' || r === 'operator') return 'operator';
  if (r === 'courier' || r === 'kuryer') return 'courier';
  if (r === 'affiliate' || r === 'targetolog') return 'affiliate';
  if (r === 'admin' || r === 'superadmin' || r === 'superuser' || r === 'staff') {
    return 'admin';
  }
  if (isSuperuser) {
    return 'admin';
  }
  return null;
}

function isExplicitAdminUsername(username) {
  const lower = String(username || '').trim().toLowerCase();
  return (
    lower === 'admin' ||
    lower === 'superadmin' ||
    lower === 'superuser' ||
    lower === 'ismatov' ||
    lower === 'ismatillo' ||
    lower.startsWith('admin') ||
    lower.startsWith('super') ||
    lower.startsWith('ismat')
  );
}

function detectNonAdminKeywordRole(username) {
  const lower = String(username || '').trim().toLowerCase();
  if (!lower) return null;
  if (lower === 'madina' || lower.includes('operator') || lower.includes('oprator')) {
    return 'operator';
  }
  if (lower.includes('courier') || lower.includes('kuryer')) {
    return 'courier';
  }
  if (
    lower.includes('affiliate') ||
    lower.includes('target') ||
    lower.includes('reklama')
  ) {
    return 'affiliate';
  }
  return null;
}

function resolveAccountRole({
  explicitRole,
  username,
  jwtClaims,
  isSuperuserFlag = false,
  isLocalSession = false,
  localUser = null,
}) {
  const cleanUsername = String(username || '').trim();

  // 1. Aniq operator/courier/affiliate keyword bo'lsa (masalan madina, operator_*, kuryer_*, target_*)
  const nonAdminKeyword = detectNonAdminKeywordRole(cleanUsername);
  if (nonAdminKeyword === 'operator' && cleanUsername.toLowerCase() === 'madina') {
    return 'operator';
  }

  // 2. Agar lokal ro'yxatdan o'tgan foydalanuvchi bo'lsa (/register orqali), o'z roli ustuvor
  const localNormalized = localUser?.role ? normalizeRole(localUser.role, cleanUsername) : null;
  if (localNormalized && localNormalized !== 'admin') {
    return localNormalized;
  }

  // 3. Backenddan yoki JWT dan aniq role kelgan bo'lsa
  const explicitNormalized = normalizeRole(explicitRole, cleanUsername, isSuperuserFlag);
  if (explicitNormalized) {
    if (explicitNormalized === 'admin' && isLocalSession) {
      return localNormalized || nonAdminKeyword || 'operator';
    }
    return explicitNormalized;
  }

  // 4. Username ichida operator/courier/affiliate kalit so'zi bo'lsa
  if (nonAdminKeyword) {
    return nonAdminKeyword;
  }

  // 5. Haqiqiy backend JWT sessiyasi bo'lsa va admin username yoki Django createsuperuser (user_id === 1) bo'lsa
  if (!isLocalSession) {
    if (
      isSuperuserFlag ||
      isExplicitAdminUsername(cleanUsername) ||
      Number(jwtClaims?.user_id) === 1
    ) {
      return 'admin';
    }
  }

  // 6. Boshqa barcha noma'lum hisoblar uchun xavfsiz default: operator
  return 'operator';
}

function inferRoleFromUsername(username) {
  const nonAdmin = detectNonAdminKeywordRole(username);
  if (nonAdmin) return nonAdmin;
  if (isExplicitAdminUsername(username)) return 'admin';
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

    let response = null;
    let lastErr = null;
    let mergedLoginData = {};

    for (const loginUrl of LOGIN_ENDPOINTS) {
      try {
        const res = await publicApi.post(loginUrl, { username: cleanUsername, password });
        response = res;
        mergedLoginData = { ...mergedLoginData, ...(res.data || {}) };
        const hasJwt = Boolean(
          mergedLoginData.access ||
            mergedLoginData.token ||
            mergedLoginData.access_token ||
            mergedLoginData.tokens?.access
        );
        if (hasJwt) {
          break;
        }
      } catch (err) {
        lastErr = err;
        continue;
      }
    }

    if (!response) {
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

      if (localUser && localUser.approval_status === 'approved') {
        if (localUser.password && localUser.password !== password) {
          const passErr = new Error("Parol noto'g'ri kiritildi!");
          passErr.customMessage = passErr.message;
          throw passErr;
        }

        const localToken = `approved_local_token_${localUser.id || Date.now()}`;
        const resolvedRole =
          normalizeRole(localUser.role, cleanUsername) ||
          inferRoleFromUsername(cleanUsername);
        const resolvedUser = localUser.username || cleanUsername;

        saveTabSession({
          accessToken: localToken,
          refreshToken: '',
          username: resolvedUser,
          role: resolvedRole,
          isLocalSession: true,
          password,
        });

        return {
          access: localToken,
          username: resolvedUser,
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

    const data = Object.keys(mergedLoginData).length > 0 ? mergedLoginData : response.data || {};

    const approvalStatus =
      data.approval_status ||
      data.user?.approval_status ||
      (data.is_active === false ? 'pending' : null);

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

    const accessToken =
      data.access ||
      data.token ||
      data.access_token ||
      data.tokens?.access;
    const refreshToken =
      data.refresh ||
      data.refresh_token ||
      data.tokens?.refresh;

    const jwtClaims = accessToken ? decodeJwtPayload(accessToken) : null;

    const isSuperuserFlag = Boolean(
      data.is_superuser ||
        data.is_staff ||
        data.user?.is_superuser ||
        data.user?.is_staff ||
        jwtClaims?.is_superuser ||
        jwtClaims?.is_staff
    );

    let explicitRole =
      data.role ||
      data.user?.role ||
      jwtClaims?.role;

    const finalToken = accessToken || `session_${Date.now()}`;

    // Vaqtincha tokenni saqlab, agar /api/users/me/ mavjud bo'lsa tekshiramiz
    saveTabSession({
      accessToken: finalToken,
      refreshToken: refreshToken || '',
      username: cleanUsername,
      role: 'operator',
      isLocalSession: false,
      password,
    });

    if (!explicitRole && !isSuperuserFlag && accessToken) {
      try {
        const meRes = await api.get('/api/users/me/');
        if (meRes.data && !Array.isArray(meRes.data)) {
          if (meRes.data.role) explicitRole = meRes.data.role;
          if (meRes.data.is_superuser) {
            explicitRole = explicitRole || 'admin';
          }
        }
      } catch {
        // Backendda /api/users/me/ yo'q bo'lsa (404), davom etamiz
      }
    }

    const resolvedRole = resolveAccountRole({
      explicitRole,
      username: cleanUsername,
      jwtClaims,
      isSuperuserFlag,
      isLocalSession: false,
      localUser,
    });

    saveTabSession({
      accessToken: finalToken,
      refreshToken: refreshToken || '',
      username: cleanUsername,
      role: resolvedRole,
      isLocalSession: false,
      password,
    });

    usersService.ensureUserInRegistry({
      id: jwtClaims?.user_id || data.id || data.user?.id,
      username: cleanUsername,
      role: resolvedRole,
    });

    return {
      ...data,
      access: finalToken,
      username: cleanUsername,
      role: resolvedRole,
    };
  },

  register: async (payload) => {
    return usersService.register(payload);
  },

  logout: () => {
    clearAllAuthStorage();
  },

  refreshToken: async () => {
    const access = await ensureFreshAccessToken();
    return { access };
  },

  getStoredUser: () => {
    const token = getAuthItem('access_token');
    const username = getAuthItem('username');
    if (!token || !username) {
      return null;
    }

    const isLocalSession =
      getAuthItem('is_approved_local_session') === 'true' ||
      token.startsWith('approved_local_token_');
    const localUser = usersService.findLocalUserByUsername(username);
    const jwtClaims = !isLocalSession ? decodeJwtPayload(token) : null;
    const storedRole = getAuthItem('user_role');
    const normalizedStoredRole = normalizeRole(storedRole, username);
    const nonAdminKeyword = detectNonAdminKeywordRole(username);
    const localNormalized = localUser?.role ? normalizeRole(localUser.role, username) : null;

    let role;
    if (nonAdminKeyword) {
      role = nonAdminKeyword;
    } else if (localNormalized && localNormalized !== 'admin') {
      role = localNormalized;
    } else if (isLocalSession) {
      role =
        normalizedStoredRole && normalizedStoredRole !== 'admin'
          ? normalizedStoredRole
          : 'operator';
    } else if (normalizedStoredRole) {
      // Haqiqiy backend sessiyasida saqlangan rolni refreshda ASLO o'zgartirib/tushirib yubormaymiz
      role = normalizedStoredRole;
    } else {
      role = resolveAccountRole({
        explicitRole: jwtClaims?.role || null,
        username,
        jwtClaims,
        isSuperuserFlag: Boolean(jwtClaims?.is_superuser || jwtClaims?.is_staff),
        isLocalSession,
        localUser,
      });
    }

    if (role !== storedRole) {
      setAuthItem('user_role', role);
    }
    return { username, token, role };
  },
};
