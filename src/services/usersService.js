import api, { publicApi } from './api.js';

const LEGACY_STORAGE_KEYS = [
  'lider_crm_users_registry',
  'lider_crm_local_users',
  'users_registry',
  'lider_crm_registered_users',
  'lider_crm_registered_users_v2',
  'lider_crm_user_status_overrides_v2',
  'lider_crm_registered_users_v3',
  'lider_crm_user_status_overrides_v3',
  'lider_crm_registered_users_v4',
  'lider_crm_user_status_overrides_v4',
  'lider_crm_users_sync',
];

let usersBroadcastChannel = null;

function getUsersBroadcastChannel() {
  if (usersBroadcastChannel) return usersBroadcastChannel;
  try {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      usersBroadcastChannel = new BroadcastChannel('lider_crm_users_channel');
      usersBroadcastChannel.onmessage = () => {
        cachedBackendUsersList = null;
        lastUsersFetchAt = 0;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('users:updated'));
        }
      };
    }
  } catch {
    // ignore
  }
  return usersBroadcastChannel;
}

getUsersBroadcastChannel();

export function clearLocalUsersStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // ignore storage errors
  }
}

// Ilova yuklanganda barcha eski localStorage user kalitlarini tozalab tashlaymiz
clearLocalUsersStorage();

function emitUsersUpdatedSignal() {
  try {
    const nowStr = String(Date.now());
    const ch = getUsersBroadcastChannel();
    if (ch) {
      ch.postMessage({ type: 'users:updated', ts: nowStr });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('users:updated'));
    }
  } catch {
    // ignore
  }
}

export const DEFAULT_REGION_OPTIONS = [
  { value: 'tashkent_sh', label: 'Toshkent shahri' },
  { value: 'tashkent_v', label: 'Toshkent viloyati' },
  { value: 'fergana', label: "Farg'ona viloyati" },
  { value: 'andijan', label: 'Andijon viloyati' },
  { value: 'namangan', label: 'Namangan viloyati' },
  { value: 'samarqand', label: 'Samarqand viloyati' },
];

const REGION_KEY_ALIAS_MAP = {
  tashkent_sh: 'tashkent_sh',
  toshkent: 'tashkent_sh',
  tashkent: 'tashkent_sh',
  'toshkent shahri': 'tashkent_sh',
  toshkent_sh: 'tashkent_sh',
  toshkent_shahri: 'tashkent_sh',

  tashkent_v: 'tashkent_v',
  'toshkent viloyati': 'tashkent_v',
  toshkent_v: 'tashkent_v',
  toshkent_viloyati: 'tashkent_v',

  fergana: 'fergana',
  "farg'ona": 'fergana',
  fargona: 'fergana',
  "farg'ona viloyati": 'fergana',
  fargona_viloyati: 'fergana',

  andijan: 'andijan',
  andijon: 'andijan',
  'andijon viloyati': 'andijan',
  andijon_viloyati: 'andijan',

  namangan: 'namangan',
  'namangan viloyati': 'namangan',
  namangan_viloyati: 'namangan',

  samarqand: 'samarqand',
  samarkand: 'samarqand',
  'samarqand viloyati': 'samarqand',
  samarqand_viloyati: 'samarqand',
};

export function normalizeRegionKey(inputRegion) {
  const trimmed = String(inputRegion || '').trim();
  if (!trimmed) return 'tashkent_sh';
  const lower = trimmed.toLowerCase();
  if (REGION_KEY_ALIAS_MAP[lower]) {
    return REGION_KEY_ALIAS_MAP[lower];
  }
  const exactOption = DEFAULT_REGION_OPTIONS.find(
    (opt) => opt.value.toLowerCase() === lower || opt.label.toLowerCase() === lower
  );
  return exactOption ? exactOption.value : trimmed;
}

export function getRegionLabel(regionKey) {
  if (!regionKey) return '';
  const normalized = normalizeRegionKey(regionKey);
  const found = DEFAULT_REGION_OPTIONS.find((opt) => opt.value === normalized);
  return found ? found.label : String(regionKey);
}

export function normalizeBackendRole(role) {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'affiliete' || r === 'affiliate' || r === 'targetolog') return 'affiliate';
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
  if (r === 'admin' || r === 'superadmin' || r === 'superuser') return 'admin';
  return r || 'operator';
}

const REGISTER_ENDPOINTS = [
  '/api/users/register/',
  '/api/register/',
  '/api/auth/register/',
];

let cachedBackendRegionChoices = null;
let lastUsersFetchAt = 0;
let cachedBackendUsersList = null;
let inFlightUsersPromise = null;

function normalizeChoicesArray(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return null;
  const parsed = rawList
    .map((item) => {
      if (!item) return null;
      if (Array.isArray(item) && item.length >= 2) {
        return { value: String(item[0]), label: String(item[1]) };
      }
      if (typeof item === 'string') {
        return { value: item, label: item };
      }
      if (typeof item === 'object') {
        const val =
          item.value ?? item.key ?? item.code ?? item.slug ?? item.id ?? item.name;
        const lbl =
          item.display_name ??
          item.label ??
          item.name_uz ??
          item.name ??
          item.title ??
          val;
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return { value: String(val), label: String(lbl ?? val) };
        }
      }
      return null;
    })
    .filter((item) => item && item.value !== '' && !item.label.startsWith('---'));

  return parsed.length > 0 ? parsed : null;
}

function extractRegionChoicesFromResponse(data) {
  if (!data || typeof data !== 'object') return null;

  const postChoices =
    data?.actions?.POST?.region?.choices ||
    data?.actions?.PUT?.region?.choices ||
    data?.actions?.PATCH?.region?.choices ||
    data?.region?.choices;
  const fromOptions = normalizeChoicesArray(postChoices);
  if (fromOptions) return fromOptions;

  if (Array.isArray(data)) {
    return normalizeChoicesArray(data);
  }

  const nestedList =
    data.regions ||
    data.region_choices ||
    data.region ||
    data.choices?.region ||
    data.choices ||
    data.results;
  if (Array.isArray(nestedList)) {
    return normalizeChoicesArray(nestedList);
  }

  return null;
}

function extractUsersList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data)) return data.data;
  return null;
}

function formatBackendUser(u, defaultStatus = null) {
  if (!u || typeof u !== 'object') return null;
  const resolvedStatus =
    u.approval_status ||
    u.status ||
    defaultStatus ||
    (typeof u.is_active === 'boolean'
      ? u.is_active
        ? 'approved'
        : 'pending'
      : 'pending');

  return {
    ...u,
    raw_role: u.role,
    role: normalizeBackendRole(u.role),
    approval_status: resolvedStatus,
    status: resolvedStatus,
  };
}

async function resolveRealBackendUserId(user) {
  const rawId = typeof user === 'object' ? user?.id ?? user?.pk : user;
  const numericId = Number(rawId);

  // Haqiqiy baza integer ID bo'lsa (timestamp emas)
  if (
    rawId !== undefined &&
    rawId !== null &&
    String(rawId).trim() !== '' &&
    Number.isInteger(numericId) &&
    numericId > 0 &&
    numericId < 1_000_000_000
  ) {
    return numericId;
  }

  // Agar faqat username berilgan bo'lsa, backenddan ro'yxatni olib aniq ID ni topamiz
  const uname =
    typeof user === 'object' ? String(user?.username || '').trim().toLowerCase() : '';
  if (uname) {
    const list = await usersService.getUsers({ _force: true });
    const found = list.find(
      (item) => String(item?.username || '').trim().toLowerCase() === uname
    );
    if (found && (found.id ?? found.pk)) {
      return found.id ?? found.pk;
    }
  }

  throw new Error("Foydalanuvchining Backend bazasidagi ID raqami topilmadi!");
}

export const usersService = {
  // Backenddan region (viloyat) choices'larni olish (OPTIONS orqali yoki REGION_CHOICES ro'yxati)
  getRegionChoices: async () => {
    if (cachedBackendRegionChoices) {
      return cachedBackendRegionChoices;
    }

    for (const endpoint of REGISTER_ENDPOINTS) {
      try {
        const res = await publicApi.options(endpoint);
        const extracted = extractRegionChoicesFromResponse(res.data);
        if (extracted) {
          cachedBackendRegionChoices = extracted;
          return cachedBackendRegionChoices;
        }
      } catch {
        // Keyingi endpointni sinab ko'ramiz
      }
    }

    cachedBackendRegionChoices = DEFAULT_REGION_OPTIONS;
    return DEFAULT_REGION_OPTIONS;
  },

  // Ro'yxatdan o'tish: POST /api/users/register/ (faqat backend bazasiga yoziladi)
  register: async (payload) => {
    clearLocalUsersStorage();
    const uiRole = normalizeBackendRole(payload.role || 'affiliate');
    // Django backendda Targetolog roli 'affiliete' deb nomlangan (choices: admin, operator, courier, affiliete)
    const primaryBackendRole = uiRole === 'affiliate' ? 'affiliete' : uiRole;
    const finalRegion = normalizeRegionKey(payload.region);
    const cleanUsername = String(payload.username || '').trim();
    const cleanPhone = String(payload.phone_number || payload.phone || '').trim();
    const cleanFirstName = String(payload.first_name || '').trim();
    const cleanLastName = String(payload.last_name || '').trim();

    const buildBody = (roleValue) => ({
      username: cleanUsername,
      password: payload.password,
      password2: payload.password,
      role: roleValue,
      phone_number: cleanPhone,
      phone: cleanPhone,
      first_name: cleanFirstName,
      last_name: cleanLastName,
      region: finalRegion,
    });

    let lastError = null;
    for (const endpoint of REGISTER_ENDPOINTS) {
      try {
        let res;
        try {
          res = await publicApi.post(endpoint, buildBody(primaryBackendRole));
        } catch (roleErr) {
          // Agar backend 'affiliate' kutgan bo'lsa qayta urinib ko'ramiz
          if (
            roleErr.response?.status === 400 &&
            roleErr.response?.data?.role &&
            primaryBackendRole === 'affiliete'
          ) {
            res = await publicApi.post(endpoint, buildBody('affiliate'));
          } else {
            throw roleErr;
          }
        }

        cachedBackendUsersList = null;
        lastUsersFetchAt = 0;
        emitUsersUpdatedSignal();
        return res.data;
      } catch (err) {
        lastError = err;
        const status = err.response?.status;
        if (status === 404 || status === 405) {
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error("Ro'yxatdan o'tish endpointi topilmadi");
  },

  syncUserFromLoginAttempt: async () => null,

  // Foydalanuvchilar ro'yxati: faqat Django backenddan (GET /api/users/) olinadi
  getUsers: async (params = {}) => {
    clearLocalUsersStorage();

    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    const forceRefresh = Boolean(cleanParams._force);
    delete cleanParams._force;

    const now = Date.now();
    let backendUsers = cachedBackendUsersList;

    if (forceRefresh || !backendUsers || now - lastUsersFetchAt > 1500) {
      if (!inFlightUsersPromise) {
        inFlightUsersPromise = (async () => {
          const byIdMap = new Map();

          const addUsersToMap = (list, defaultStatus = null) => {
            if (!Array.isArray(list)) return;
            list.forEach((rawUser) => {
              const formatted = formatBackendUser(rawUser, defaultStatus);
              if (!formatted) return;
              const key = String(formatted.id ?? formatted.pk ?? formatted.username ?? '')
                .trim()
                .toLowerCase();
              if (!key) return;
              byIdMap.set(key, {
                ...(byIdMap.get(key) || {}),
                ...formatted,
              });
            });
          };

          const res = await api.get('/api/users/');
          const list = extractUsersList(res.data);
          if (list) {
            addUsersToMap(list);
          }

          const finalList = Array.from(byIdMap.values());

          // Tasdiqlashni kutayotgan (pending) userlar jadvalning eng yuqorisida ko'rinsin
          const statusRank = { pending: 0, approved: 1, rejected: 2 };
          finalList.sort((a, b) => {
            const rankA = statusRank[a.approval_status] ?? 1;
            const rankB = statusRank[b.approval_status] ?? 1;
            if (rankA !== rankB) return rankA - rankB;
            const idA = Number(a.id) || 0;
            const idB = Number(b.id) || 0;
            return idB - idA;
          });

          cachedBackendUsersList = finalList;
          lastUsersFetchAt = Date.now();
          return finalList;
        })().finally(() => {
          inFlightUsersPromise = null;
        });
      }
      backendUsers = await inFlightUsersPromise;
    }

    let result = Array.isArray(backendUsers) ? [...backendUsers] : [];

    if (cleanParams.role) {
      const targetRole = normalizeBackendRole(cleanParams.role);
      result = result.filter((u) => normalizeBackendRole(u.role) === targetRole);
    }

    if (cleanParams.approval_status) {
      result = result.filter((u) => {
        const status =
          u.approval_status || (u.is_active === false ? 'pending' : 'approved');
        return status === cleanParams.approval_status;
      });
    }

    return result;
  },

  ensureUserInRegistry: () => {},

  syncUsersFromOrders: () => {},

  syncSharedRegistry: async () => false,

  findLocalUserByUsername: (username) => {
    const clean = String(username || '').trim().toLowerCase();
    if (!clean || !Array.isArray(cachedBackendUsersList)) return null;
    return (
      cachedBackendUsersList.find(
        (u) => String(u.username || '').trim().toLowerCase() === clean
      ) || null
    );
  },

  // 1. Foydalanuvchini tasdiqlash: POST /api/users/${id}/approve/
  // Faqatgina backend 200 OK (2xx) qaytargandagina muvaffaqiyatli hisoblanadi
  approveUser: async (user) => {
    clearLocalUsersStorage();
    const id = await resolveRealBackendUserId(user);
    const username = typeof user === 'object' ? user?.username : undefined;

    const res = await api.post(
      `/api/users/${id}/approve/`,
      username
        ? { username, approval_status: 'approved', is_active: true }
        : { approval_status: 'approved', is_active: true }
    );

    if (!res || res.status < 200 || res.status >= 300) {
      throw new Error('Backend foydalanuvchini tasdiqlamadi');
    }

    cachedBackendUsersList = null;
    lastUsersFetchAt = 0;
    emitUsersUpdatedSignal();
    return res.data;
  },

  // 2. Foydalanuvchini rad etish: POST /api/users/${id}/reject/
  // Faqatgina backend 200 OK (2xx) qaytargandagina muvaffaqiyatli hisoblanadi
  rejectUser: async (user) => {
    clearLocalUsersStorage();
    const id = await resolveRealBackendUserId(user);
    const username = typeof user === 'object' ? user?.username : undefined;

    const res = await api.post(
      `/api/users/${id}/reject/`,
      username
        ? { username, approval_status: 'rejected', is_active: false }
        : { approval_status: 'rejected', is_active: false }
    );

    if (!res || res.status < 200 || res.status >= 300) {
      throw new Error('Backend foydalanuvchini rad etmadi');
    }

    cachedBackendUsersList = null;
    lastUsersFetchAt = 0;
    emitUsersUpdatedSignal();
    return res.data;
  },
};
