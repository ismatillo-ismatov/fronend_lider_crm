const SESSION_CRED_KEY = 'lider_crm_session_key';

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

export function saveSessionCredentials(username, password) {
  try {
    if (!username || !password) return;
    const json = JSON.stringify({ u: String(username).trim(), p: password });
    const encoded = btoa(
      encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, p1) =>
        String.fromCharCode(parseInt(p1, 16))
      )
    );
    localStorage.setItem(SESSION_CRED_KEY, encoded);
  } catch {
    // ignore storage errors
  }
}

export function getSessionCredentials() {
  try {
    const encoded = localStorage.getItem(SESSION_CRED_KEY);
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
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('backend_bridge_access_token');
  localStorage.removeItem('backend_bridge_refresh_token');
  localStorage.removeItem('username');
  localStorage.removeItem('user_role');
  localStorage.removeItem('is_approved_local_session');
  localStorage.removeItem(SESSION_CRED_KEY);
}
