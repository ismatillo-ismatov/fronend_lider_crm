import { ensureFreshAccessToken, publicApi } from './api.js';
import { usersService } from './usersService.js';
import {
  clearAllAuthStorage,
  decodeJwtPayload,
  getAuthItem,
  getBridgeAccessToken,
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
  if (
    r === 'courier' ||
    r === 'kuryer' ||
    r === 'kuliyer' ||
    r === 'kulyer' ||
    r === 'curier' ||
    r === 'culier' ||
    r === 'kurier' ||
    r === 'couirer'
  ) {
    return 'courier';
  }
  if (r === 'affiliate' || r === 'affiliete' || r === 'targetolog') return 'affiliate';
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
  if (
    lower.includes('courier') ||
    lower.includes('kuryer') ||
    lower.includes('kuliy') ||
    lower.includes('kulyer') ||
    lower.includes('curier') ||
    lower.includes('kurier')
  ) {
    return 'courier';
  }
  if (
    lower.includes('affiliate') ||
    lower.includes('affiliete') ||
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
  localUser = null,
}) {
  const cleanUsername = String(username || '').trim();

  // 1. Aniq operator/courier/affiliate keyword bo'lsa (masalan madina)
  const nonAdminKeyword = detectNonAdminKeywordRole(cleanUsername);
  if (nonAdminKeyword === 'operator' && cleanUsername.toLowerCase() === 'madina') {
    return 'operator';
  }

  // 2. Backenddan yoki JWT dan aniq role kelgan bo'lsa
  const explicitNormalized = normalizeRole(explicitRole, cleanUsername, isSuperuserFlag);
  if (explicitNormalized) {
    return explicitNormalized;
  }

  // 3. Backend user yozuvidan role
  const localNormalized = localUser?.role ? normalizeRole(localUser.role, cleanUsername) : null;
  if (localNormalized) {
    return localNormalized;
  }

  // 4. Username ichida operator/courier/affiliate kalit so'zi bo'lsa
  if (nonAdminKeyword) {
    return nonAdminKeyword;
  }

  // 5. Superuser flag, admin username yoki Django createsuperuser (user_id === 1)
  if (
    isSuperuserFlag ||
    isExplicitAdminUsername(cleanUsername) ||
    Number(jwtClaims?.user_id) === 1
  ) {
    return 'admin';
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
  if (err?.customMessage) {
    return err.customMessage;
  }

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

  if (localUser && !isExplicitAdminUsername(username)) {
    const status =
      localUser.approval_status || (localUser.is_active === false ? 'pending' : 'approved');
    if (status === 'pending') {
      return "Sizning hisobingiz hali Superadmin tomonidan tasdiqlanmagan! So'rovingiz admin panelda kutmoqda — admin tasdiqlagandan so'ng tizimga kira olasiz.";
    }
    if (status === 'rejected') {
      return 'Hisobingiz Superadmin tomonidan rad etilgan!';
    }
  }

  if (backendMsg) {
    if (backendMsg === 'No active account found with the given credentials') {
      return "Login yoki parol noto'g'ri (yoki hisobingiz hali Superadmin tomonidan tasdiqlanmagan)!";
    }
    return backendMsg;
  }

  if (err?.message) {
    return err.message;
  }

  return 'Serverga ulanishda xatolik yuz berdi';
}

// FAQAT /api/token/ ishlatiladi — /api/users/login/ chaqirilmaydi (chunki u RegisterSerializer orqali yangi user yaratib yuboradi)
const LOGIN_ENDPOINTS = ['/api/token/'];

export const authService = {
  // Foydalanuvchi tizimga kirishi (faqat haqiqiy Backend JWT orqali)
  login: async (username, password) => {
    const cleanUsername = String(username || '').trim();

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
        if (!lastErr) {
          lastErr = err;
        }
        continue;
      }
    }

    if (!response) {
      const msg = extractAuthErrorMessage(lastErr, cleanUsername);
      const enhancedErr = new Error(msg);
      enhancedErr.response = lastErr?.response;
      enhancedErr.customMessage = msg;
      throw enhancedErr;
    }

    const data = Object.keys(mergedLoginData).length > 0 ? mergedLoginData : response.data || {};

    const accessToken =
      data.access ||
      data.token ||
      data.access_token ||
      data.tokens?.access;
    const refreshToken =
      data.refresh ||
      data.refresh_token ||
      data.tokens?.refresh;

    if (!accessToken) {
      throw new Error('Backend JWT access token qaytarmadi');
    }

    const jwtClaims = decodeJwtPayload(accessToken);

    let backendUserRecord = null;
    try {
      const uRes = await publicApi.get('/api/users/', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const rawList = Array.isArray(uRes.data)
        ? uRes.data
        : Array.isArray(uRes.data?.results)
        ? uRes.data.results
        : [];
      backendUserRecord =
        rawList.find(
          (u) => String(u?.username || '').trim().toLowerCase() === cleanUsername.toLowerCase()
        ) || null;
    } catch {
      // ignore
    }

    if (!backendUserRecord) {
      const bridgeToken = getBridgeAccessToken();
      if (bridgeToken) {
        try {
          const uRes = await publicApi.get('/api/users/', {
            headers: { Authorization: `Bearer ${bridgeToken}` },
          });
          const rawList = Array.isArray(uRes.data)
            ? uRes.data
            : Array.isArray(uRes.data?.results)
            ? uRes.data.results
            : [];
          backendUserRecord =
            rawList.find(
              (u) =>
                String(u?.username || '').trim().toLowerCase() === cleanUsername.toLowerCase()
            ) || null;
        } catch {
          // ignore
        }
      }
    }

    if (!backendUserRecord) {
      backendUserRecord = usersService.findLocalUserByUsername(cleanUsername);
    }

    const isAdminAccount =
      isExplicitAdminUsername(cleanUsername) ||
      data.role === 'admin' ||
      data.user?.role === 'admin' ||
      backendUserRecord?.role === 'admin' ||
      Boolean(
        data.is_superuser ||
          data.user?.is_superuser ||
          backendUserRecord?.is_superuser ||
          jwtClaims?.is_superuser
      );

    const approvalStatus =
      backendUserRecord?.approval_status ||
      data.approval_status ||
      data.user?.approval_status ||
      (data.is_active === false || backendUserRecord?.is_active === false ? 'pending' : null);

    if (!isAdminAccount) {
      if (approvalStatus === 'pending' || (data.is_active === false && approvalStatus !== 'approved')) {
        const pendingErr = new Error(
          "Sizning hisobingiz hali Superadmin tomonidan tasdiqlanmagan! So'rovingiz admin panelda kutmoqda — admin tasdiqlagandan so'ng tizimga kira olasiz."
        );
        pendingErr.customMessage = pendingErr.message;
        pendingErr.isPendingApproval = true;
        throw pendingErr;
      }

      if (approvalStatus === 'rejected') {
        const rejectedErr = new Error('Hisobingiz Superadmin tomonidan rad etilgan!');
        rejectedErr.customMessage = rejectedErr.message;
        throw rejectedErr;
      }
    }

    const isSuperuserFlag = Boolean(
      data.is_superuser ||
        data.is_staff ||
        data.user?.is_superuser ||
        data.user?.is_staff ||
        backendUserRecord?.is_superuser ||
        backendUserRecord?.is_staff ||
        jwtClaims?.is_superuser ||
        jwtClaims?.is_staff
    );

    const explicitRole =
      backendUserRecord?.role ||
      data.role ||
      data.user?.role ||
      jwtClaims?.role;

    const resolvedRole = resolveAccountRole({
      explicitRole,
      username: cleanUsername,
      jwtClaims,
      isSuperuserFlag,
      localUser: backendUserRecord,
    });

    const resolvedUserId =
      backendUserRecord?.id ??
      data.user?.id ??
      data.id ??
      jwtClaims?.user_id ??
      null;

    if (
      resolvedRole === 'admin' &&
      backendUserRecord?.id &&
      String(backendUserRecord.role || '').toLowerCase() !== 'admin'
    ) {
      publicApi
        .patch(
          `/api/users/${backendUserRecord.id}/`,
          { role: 'admin' },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )
        .catch(() => null);
    }

    saveTabSession({
      accessToken,
      refreshToken: refreshToken || '',
      username: cleanUsername,
      role: resolvedRole,
      isLocalSession: false,
      password,
    });

    return {
      ...data,
      id: resolvedUserId,
      access: accessToken,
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

    // Soxta lokal tokenlar bo'lsa sessiyani bekor qilamiz
    if (
      token.startsWith('approved_local_token_') ||
      token.startsWith('session_')
    ) {
      clearAllAuthStorage();
      return null;
    }

    const jwtClaims = decodeJwtPayload(token);
    const storedRole = getAuthItem('user_role');
    const normalizedStoredRole = normalizeRole(storedRole, username);
    const nonAdminKeyword = detectNonAdminKeywordRole(username);

    let role;
    if (nonAdminKeyword && username.toLowerCase() === 'madina') {
      role = 'operator';
    } else if (normalizedStoredRole) {
      role = normalizedStoredRole;
    } else {
      role = resolveAccountRole({
        explicitRole: jwtClaims?.role || null,
        username,
        jwtClaims,
        isSuperuserFlag: Boolean(jwtClaims?.is_superuser || jwtClaims?.is_staff),
      });
    }

    if (role !== storedRole) {
      setAuthItem('user_role', role);
    }
    return {
      id: jwtClaims?.user_id ?? null,
      username,
      token,
      role,
    };
  },
};
