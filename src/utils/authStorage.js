const SESSION_CRED_KEY = 'lider_crm_session_key';
const ROLE_SESSIONS_KEY = 'lider_crm_role_sessions';
const TAB_LOGGED_OUT_KEY = 'lider_crm_tab_logged_out';

function getTabStore() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // ignore security error
  }
  return typeof localStorage !== 'undefined' ? localStorage : null;
}

function getLocalStore() {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // ignore
  }
  return null;
}

export function decodeJwtPayload(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const rawBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = rawBase64.padEnd(
      rawBase64.length + ((4 - (rawBase64.length % 4)) % 4),
      '='
    );
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function isJwtExpired(token, bufferSeconds = 15) {
  if (!token || typeof token !== 'string') return true;
  if (
    token.startsWith('approved_local_token_') ||
    token.startsWith('session_')
  ) {
    return false;
  }
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') {
    return false;
  }
  return payload.exp * 1000 <= Date.now() + bufferSeconds * 1000;
}

export function encodeCredentials(username, password) {
  try {
    if (!username || !password) return null;
    const json = JSON.stringify({ u: String(username).trim(), p: password });
    return btoa(
      encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, p1) =>
        String.fromCharCode(parseInt(p1, 16))
      )
    );
  } catch {
    return null;
  }
}

function getRoleSessionsMap() {
  const local = getLocalStore();
  if (!local) return {};
  try {
    const raw = local.getItem(ROLE_SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveRoleSessionsMap(map) {
  const local = getLocalStore();
  if (!local) return;
  try {
    const nextJson = JSON.stringify(map);
    if (local.getItem(ROLE_SESSIONS_KEY) !== nextJson) {
      local.setItem(ROLE_SESSIONS_KEY, nextJson);
    }
  } catch {
    // ignore storage errors
  }
}

function getExpectedRoleForCurrentUrl() {
  if (typeof window === 'undefined' || !window.location) return 'any';
  const host = (window.location.hostname || '').toLowerCase();
  const path = (window.location.pathname || '').toLowerCase();
  const hash = (window.location.hash || '').toLowerCase();

  if (
    path.startsWith('/login') ||
    path.startsWith('/register') ||
    hash.startsWith('#/login') ||
    hash.startsWith('#/register')
  ) {
    return null;
  }
  if (path.startsWith('/courier') || hash.startsWith('#/courier')) {
    return 'courier';
  }
  if (
    host.startsWith('operator.') ||
    path.startsWith('/operator') ||
    hash.startsWith('#/operator')
  ) {
    return 'operator';
  }
  if (
    host.startsWith('target.') ||
    host.startsWith('affiliate.') ||
    path.startsWith('/targetolog') ||
    path.startsWith('/affiliate') ||
    path.startsWith('/dashboard') ||
    path.startsWith('/stats') ||
    hash.startsWith('#/targetolog') ||
    hash.startsWith('#/dashboard')
  ) {
    return 'affiliate';
  }
  if (
    path.startsWith('/superadmin') ||
    path.startsWith('/superuser') ||
    path.startsWith('/admin') ||
    path.startsWith('/crm') ||
    path.startsWith('/panel') ||
    hash.startsWith('#/superadmin') ||
    hash.startsWith('#/superuser') ||
    hash.startsWith('#/admin')
  ) {
    return 'admin';
  }
  return 'any';
}

function isFakeLocalToken(token) {
  return (
    typeof token === 'string' &&
    (token.startsWith('approved_local_token_') || token.startsWith('session_'))
  );
}

export function hydrateTabSessionIfNeeded() {
  const tab = getTabStore();
  const local = getLocalStore();
  if (!tab || !local) return;

  const currentTabToken = tab.getItem('access_token');
  if (isFakeLocalToken(currentTabToken)) {
    tab.removeItem('access_token');
    tab.removeItem('refresh_token');
    tab.removeItem('username');
    tab.removeItem('user_role');
    tab.removeItem('is_approved_local_session');
    tab.removeItem(SESSION_CRED_KEY);
  }

  const map = getRoleSessionsMap();
  let mapCleaned = false;
  Object.keys(map).forEach((rKey) => {
    if (isFakeLocalToken(map[rKey]?.access_token)) {
      delete map[rKey];
      mapCleaned = true;
    }
  });
  if (mapCleaned) {
    saveRoleSessionsMap(map);
  }

  // Eski (legacy) localStorage sessiyasi bo'lsa, uni ham role map'ga ko'chirib qo'yamiz
  const legacyToken = local.getItem('access_token');
  const legacyUser = local.getItem('username');
  const legacyRole = local.getItem('user_role') || 'operator';
  if (legacyToken && isFakeLocalToken(legacyToken)) {
    local.removeItem('access_token');
    local.removeItem('refresh_token');
    local.removeItem('username');
    local.removeItem('user_role');
    local.removeItem('is_approved_local_session');
  } else if (legacyToken && legacyUser && !map[legacyRole]) {
    map[legacyRole] = {
      access_token: legacyToken,
      refresh_token: local.getItem('refresh_token') || '',
      username: legacyUser,
      user_role: legacyRole,
      is_approved_local_session: '',
      session_key: local.getItem(SESSION_CRED_KEY) || '',
      updatedAt: Date.now(),
    };
    saveRoleSessionsMap(map);
  }

  const expectedRole = getExpectedRoleForCurrentUrl();
  const currentTabRole = tab.getItem('user_role');

  // Agar shu tabda foydalanuvchi allaqachon tizimga kirgan bo'lsa va URL roliga mos bo'lsa, o'zgartirmaymiz!
  if (tab.getItem('access_token') && tab.getItem('username')) {
    if (
      !expectedRole ||
      expectedRole === 'any' ||
      currentTabRole === expectedRole ||
      !map[expectedRole]?.access_token
    ) {
      return;
    }
  }

  // Agar foydalanuvchi shu tabda ataylab "Chiqish (Logout)" bosgan bo'lsa, qayta tiklamaymiz
  if (tab.getItem(TAB_LOGGED_OUT_KEY) === 'true') {
    return;
  }

  if (!expectedRole) {
    return;
  }

  let chosen = null;
  if (expectedRole !== 'any') {
    chosen = map[expectedRole] || null;
  } else {
    // Vitrina (/) sahifasida eng oxirgi faol sessiyani olamiz
    const entries = Object.values(map).filter(
      (s) => s && s.access_token && !isFakeLocalToken(s.access_token) && s.username
    );
    entries.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    chosen = entries[0] || null;
  }

  if (chosen && chosen.access_token && !isFakeLocalToken(chosen.access_token) && chosen.username) {
    tab.setItem('access_token', chosen.access_token);
    if (chosen.refresh_token) {
      tab.setItem('refresh_token', chosen.refresh_token);
    }
    tab.setItem('username', chosen.username);
    if (chosen.user_role) {
      tab.setItem('user_role', chosen.user_role);
    }
    tab.removeItem('is_approved_local_session');
    if (chosen.session_key) {
      tab.setItem(SESSION_CRED_KEY, chosen.session_key);
    }
  }
}

export function getAuthItem(key) {
  hydrateTabSessionIfNeeded();
  const tab = getTabStore();
  if (!tab) return null;
  return tab.getItem(key);
}

export function setAuthItem(key, value) {
  const tab = getTabStore();
  if (!tab) return;
  if (value === null || value === undefined) {
    tab.removeItem(key);
  } else {
    tab.setItem(key, String(value));
  }
  syncCurrentTabToRoleMap();
}

export function removeAuthItem(key) {
  const tab = getTabStore();
  if (!tab) return;
  tab.removeItem(key);
  syncCurrentTabToRoleMap();
}

function syncCurrentTabToRoleMap() {
  const tab = getTabStore();
  const local = getLocalStore();
  if (!tab || !local) return;

  const accessToken = tab.getItem('access_token');
  const username = tab.getItem('username');
  const role = tab.getItem('user_role');
  if (!accessToken || !username || !role) return;

  const map = getRoleSessionsMap();
  const prev = map[role];
  const nextRefresh = tab.getItem('refresh_token') || prev?.refresh_token || '';
  const nextIsLocal = tab.getItem('is_approved_local_session') || '';
  const nextSessionKey = tab.getItem(SESSION_CRED_KEY) || prev?.session_key || '';

  if (
    prev &&
    prev.access_token === accessToken &&
    prev.refresh_token === nextRefresh &&
    prev.username === username &&
    prev.user_role === role &&
    prev.is_approved_local_session === nextIsLocal &&
    prev.session_key === nextSessionKey
  ) {
    return;
  }

  map[role] = {
    access_token: accessToken,
    refresh_token: nextRefresh,
    username,
    user_role: role,
    is_approved_local_session: nextIsLocal,
    session_key: nextSessionKey,
    updatedAt: Date.now(),
  };
  saveRoleSessionsMap(map);
}

export function saveTabSession({
  accessToken,
  refreshToken,
  username,
  role,
  isLocalSession = false,
  password,
}) {
  const tab = getTabStore();
  const local = getLocalStore();
  if (!tab) return;

  tab.removeItem(TAB_LOGGED_OUT_KEY);
  if (accessToken) {
    tab.setItem('access_token', accessToken);
  }
  if (refreshToken) {
    tab.setItem('refresh_token', refreshToken);
  }
  if (username) {
    tab.setItem('username', username);
  }
  if (role) {
    tab.setItem('user_role', role);
  }
  if (isLocalSession) {
    tab.setItem('is_approved_local_session', 'true');
  } else {
    tab.removeItem('is_approved_local_session');
  }

  if (username && password) {
    const encoded = encodeCredentials(username, password);
    if (encoded) {
      tab.setItem(SESSION_CRED_KEY, encoded);
    }
  }

  // Real backend JWT bo'lsa bridge tokenlarni yangilaymiz (admin sessiyasi ustuvor)
  if (
    local &&
    !isLocalSession &&
    accessToken &&
    !accessToken.startsWith('approved_local_token_') &&
    !accessToken.startsWith('session_')
  ) {
    if (role === 'admin' || !local.getItem('backend_bridge_access_token')) {
      local.setItem('backend_bridge_access_token', accessToken);
      if (refreshToken) {
        local.setItem('backend_bridge_refresh_token', refreshToken);
      }
      if (username && password) {
        const bridgeCreds = encodeCredentials(username, password);
        if (bridgeCreds) {
          local.setItem('backend_bridge_session_key', bridgeCreds);
        }
      }
    }
    if (role === 'admin') {
      local.setItem('admin_bridge_access_token', accessToken);
      if (refreshToken) {
        local.setItem('admin_bridge_refresh_token', refreshToken);
      }
      if (username && password) {
        const adminCreds = encodeCredentials(username, password);
        if (adminCreds) {
          local.setItem('admin_bridge_session_key', adminCreds);
        }
      }
    }
  }

  syncCurrentTabToRoleMap();
}

export function updateTabTokens({ accessToken, refreshToken, isLocal = false }) {
  const tab = getTabStore();
  const local = getLocalStore();

  if (tab && !isLocal) {
    if (accessToken) {
      tab.setItem('access_token', accessToken);
    }
    if (refreshToken) {
      tab.setItem('refresh_token', refreshToken);
    }
    syncCurrentTabToRoleMap();
  }

  if (local) {
    if (accessToken) {
      local.setItem('backend_bridge_access_token', accessToken);
      if (tab?.getItem('user_role') === 'admin' || isLocal) {
        local.setItem('admin_bridge_access_token', accessToken);
      }
    }
    if (refreshToken) {
      local.setItem('backend_bridge_refresh_token', refreshToken);
      if (tab?.getItem('user_role') === 'admin' || isLocal) {
        local.setItem('admin_bridge_refresh_token', refreshToken);
      }
    }
  }
}

export function getBridgeAccessToken() {
  const local = getLocalStore();
  if (!local) return null;
  const adminToken = local.getItem('admin_bridge_access_token');
  if (adminToken && !isJwtExpired(adminToken, 5)) {
    return adminToken;
  }
  const map = getRoleSessionsMap();
  if (map.admin?.access_token && !isJwtExpired(map.admin.access_token, 5)) {
    return map.admin.access_token;
  }
  return local.getItem('backend_bridge_access_token');
}

export function getBridgeRefreshToken() {
  const local = getLocalStore();
  if (!local) return null;
  const adminRefresh = local.getItem('admin_bridge_refresh_token');
  if (adminRefresh && !isJwtExpired(adminRefresh, 2)) {
    return adminRefresh;
  }
  const map = getRoleSessionsMap();
  if (map.admin?.refresh_token && !isJwtExpired(map.admin.refresh_token, 2)) {
    return map.admin.refresh_token;
  }
  return local.getItem('backend_bridge_refresh_token');
}

export function getBridgeSessionCredentials() {
  const local = getLocalStore();
  if (!local) return null;
  try {
    const map = getRoleSessionsMap();
    let encoded =
      local.getItem('admin_bridge_session_key') ||
      map.admin?.session_key ||
      local.getItem('backend_bridge_session_key');
    if (!encoded) {
      const firstWithKey = Object.values(map).find(
        (s) => s && s.session_key && s.is_approved_local_session !== 'true'
      );
      encoded = firstWithKey?.session_key || null;
    }
    if (!encoded) return null;
    const json = decodeURIComponent(
      atob(encoded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(json);
    if (parsed && parsed.u && parsed.p) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSessionCredentials(username, password) {
  const tab = getTabStore();
  if (!tab || !username || !password) return;
  const encoded = encodeCredentials(username, password);
  if (encoded) {
    tab.setItem(SESSION_CRED_KEY, encoded);
    syncCurrentTabToRoleMap();
  }
}

export function getSessionCredentials() {
  hydrateTabSessionIfNeeded();
  const tab = getTabStore();
  if (!tab) return null;
  try {
    const encoded = tab.getItem(SESSION_CRED_KEY);
    if (!encoded) return null;
    const json = decodeURIComponent(
      atob(encoded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(json);
    if (parsed && parsed.u && parsed.p) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearAllAuthStorage() {
  const tab = getTabStore();
  const local = getLocalStore();

  const currentRole = tab ? tab.getItem('user_role') : null;
  const currentUsername = tab ? tab.getItem('username') : null;

  if (tab) {
    tab.removeItem('access_token');
    tab.removeItem('refresh_token');
    tab.removeItem('username');
    tab.removeItem('user_role');
    tab.removeItem('is_approved_local_session');
    tab.removeItem(SESSION_CRED_KEY);
    tab.setItem(TAB_LOGGED_OUT_KEY, 'true');
  }

  if (local) {
    const map = getRoleSessionsMap();
    if (currentRole && map[currentRole]) {
      if (
        !currentUsername ||
        map[currentRole].username?.toLowerCase() === currentUsername.toLowerCase()
      ) {
        delete map[currentRole];
        saveRoleSessionsMap(map);
      }
    }

    // Agar boshqa tablarda faol sessiya qolmagan bo'lsa, legacy localStorage kalitlarini ham tozalaymiz
    const remaining = Object.values(map).filter((s) => s && s.access_token && s.username);
    if (remaining.length === 0) {
      local.removeItem('access_token');
      local.removeItem('refresh_token');
      local.removeItem('username');
      local.removeItem('user_role');
      local.removeItem('is_approved_local_session');
      local.removeItem(SESSION_CRED_KEY);
    } else if (
      currentUsername &&
      local.getItem('username')?.toLowerCase() === currentUsername.toLowerCase()
    ) {
      const nextActive = remaining[0];
      local.setItem('access_token', nextActive.access_token);
      local.setItem('username', nextActive.username);
      local.setItem('user_role', nextActive.user_role);
    }
  }
}
