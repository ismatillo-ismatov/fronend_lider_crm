import api, { publicApi } from './api.js';

const STORAGE_KEY = 'lider_crm_users_registry';
const ROLE_SESSIONS_KEY = 'lider_crm_role_sessions';

const DEFAULT_SEED_USERS = [
  {
    id: 100,
    username: 'madina',
    first_name: 'Madina',
    last_name: 'Operator',
    phone_number: '+998901112233',
    role: 'operator',
    region: 'tashkent_sh',
    approval_status: 'approved',
    is_active: true,
    created_at: '2026-10-25T08:00:00Z',
  },
  {
    id: 101,
    username: 'target_jamshid',
    first_name: 'Jamshid',
    last_name: 'Karimov',
    phone_number: '+998901234567',
    role: 'affiliate',
    region: 'tashkent_sh',
    approval_status: 'pending',
    is_active: false,
    created_at: '2026-10-26T09:15:00Z',
  },
  {
    id: 102,
    username: 'operator_malika',
    first_name: 'Malika',
    last_name: 'Tosheva',
    phone_number: '+998935554433',
    role: 'operator',
    region: 'samarqand',
    approval_status: 'pending',
    is_active: false,
    created_at: '2026-10-26T10:30:00Z',
  },
  {
    id: 103,
    username: 'kuryer_sardor',
    first_name: 'Sardor',
    last_name: 'Aliyev',
    phone_number: '+998977778899',
    role: 'courier',
    region: 'fergana',
    approval_status: 'pending',
    is_active: false,
    created_at: '2026-10-26T11:45:00Z',
  },
];

function getLocalRegistry() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SEED_USERS));
      return [...DEFAULT_SEED_USERS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...DEFAULT_SEED_USERS];
    }
    // Default seed foydalanuvchilar (masalan madina, operator_malika) tushib qolmaganligini ta'minlaymiz
    let changed = false;
    const existingNames = new Set(
      parsed.map((u) => (u.username || '').toLowerCase()).filter(Boolean)
    );
    DEFAULT_SEED_USERS.forEach((seed) => {
      if (!existingNames.has(seed.username.toLowerCase())) {
        parsed.push(seed);
        changed = true;
      }
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return [...DEFAULT_SEED_USERS];
  }
}

function getActiveRoleSessionsUsers() {
  try {
    const raw = localStorage.getItem(ROLE_SESSIONS_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw);
    if (!map || typeof map !== 'object') return [];
    return Object.values(map)
      .filter((s) => s && s.username && s.user_role && s.user_role !== 'admin')
      .map((s, idx) => ({
        id: 200 + idx,
        username: s.username,
        role: s.user_role,
        approval_status: 'approved',
        is_active: true,
      }));
  } catch {
    return [];
  }
}

function saveLocalRegistry(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

const REGISTER_ENDPOINTS = [
  '/api/users/register/',
  '/api/register/',
  '/api/auth/register/',
  '/api/users/',
];

const USERS_LIST_ENDPOINTS = [
  '/api/users/',
  '/api/users/users/',
  '/api/users/list/',
];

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

let cachedBackendRegionChoices = null;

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

  // Ro'yxatdan o'tish: POST /api/users/register/
  register: async (payload) => {
    const cleanRole = payload.role || 'affiliate';
    const finalRegion = normalizeRegionKey(payload.region);

    const requestBody = {
      username: payload.username?.trim(),
      password: payload.password,
      password2: payload.password,
      role: cleanRole,
      phone_number: payload.phone_number?.trim() || '',
      phone: payload.phone_number?.trim() || '',
      first_name: payload.first_name?.trim() || '',
      last_name: payload.last_name?.trim() || '',
      region: finalRegion,
    };

    let backendResponse = null;

    for (const endpoint of REGISTER_ENDPOINTS) {
      try {
        const res = await api.post(endpoint, requestBody);
        backendResponse = res.data;
        break;
      } catch (err) {
        const status = err.response?.status;
        if (status === 404 || status === 405) {
          continue;
        }
        throw err;
      }
    }

    const registry = getLocalRegistry();
    const existingIdx = registry.findIndex(
      (u) => u.username?.toLowerCase() === requestBody.username?.toLowerCase()
    );

    const newUserRecord = {
      id: backendResponse?.id || backendResponse?.pk || Date.now(),
      username: requestBody.username,
      password: payload.password,
      first_name: requestBody.first_name,
      last_name: requestBody.last_name,
      phone_number: requestBody.phone_number,
      role: cleanRole,
      region: backendResponse?.region || requestBody.region,
      approval_status: backendResponse?.approval_status || 'pending',
      is_active: backendResponse?.is_active ?? false,
      created_at: backendResponse?.created_at || new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      registry[existingIdx] = { ...registry[existingIdx], ...newUserRecord };
    } else {
      registry.unshift(newUserRecord);
    }
    saveLocalRegistry(registry);

    return (
      backendResponse || {
        ...newUserRecord,
        detail:
          "Ro'yxatdan o'tish so'rovingiz adminga yuborildi. Admin tasdiqlagandan so'ng login qilishingiz mumkin!",
      }
    );
  },

  // Foydalanuvchilar ro'yxati: GET /api/users/?approval_status=pending
  getUsers: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        cleanParams[k] = v;
      }
    });

    let backendUsers = null;

    for (const endpoint of USERS_LIST_ENDPOINTS) {
      try {
        const res = await api.get(endpoint, { params: cleanParams });
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.results)
          ? res.data.results
          : null;
        if (list) {
          backendUsers = list;
          break;
        }
      } catch (err) {
        if (err.response?.status === 404) {
          continue;
        }
      }
    }

    const localUsers = getLocalRegistry();
    const sessionUsers = getActiveRoleSessionsUsers();
    const mergedMap = new Map();

    // 1. Local registry foydalanuvchilarini joylaymiz
    localUsers.forEach((lu) => {
      const key = (lu.username || String(lu.id)).toLowerCase();
      if (key) {
        mergedMap.set(key, {
          ...lu,
          approval_status:
            lu.approval_status || (lu.is_active === false ? 'pending' : 'approved'),
        });
      }
    });

    // 2. Aktiv tab sessiyalardagi foydalanuvchilarni qo'shamiz
    sessionUsers.forEach((su) => {
      const key = (su.username || '').toLowerCase();
      if (key && !mergedMap.has(key)) {
        mergedMap.set(key, su);
      }
    });

    // 3. Agar backenddan ro'yxat kelsa, ularni local ro'yxat bilan birlashtiramiz
    if (Array.isArray(backendUsers)) {
      backendUsers.forEach((u) => {
        const key = (u.username || String(u.id)).toLowerCase();
        if (!key) return;
        const localMatch = mergedMap.get(key);
        const backendExplicitStatus =
          u.approval_status ||
          (typeof u.is_active === 'boolean' ? (u.is_active ? 'approved' : 'pending') : null);

        // Agar admin local ravishda rad etgan yoki tasdiqlagan bo'lsa, backendning eski 'pending' holati uni bekor qilmasin
        let resolvedStatus =
          backendExplicitStatus ||
          localMatch?.approval_status ||
          'approved';

        if (localMatch?.approval_status === 'rejected' || u.approval_status === 'rejected') {
          resolvedStatus = 'rejected';
        } else if (localMatch?._adminDecision === 'approved') {
          resolvedStatus = 'approved';
        }

        mergedMap.set(key, {
          ...localMatch,
          ...u,
          approval_status: resolvedStatus,
          status: resolvedStatus,
          is_active:
            resolvedStatus === 'rejected'
              ? false
              : resolvedStatus === 'approved'
              ? true
              : u.is_active,
        });
      });
    }

    let result = Array.from(mergedMap.values());

    if (cleanParams.role) {
      result = result.filter((u) => {
        if (cleanParams.role === 'operator') {
          return u.role === 'operator' || u.role === 'oprator';
        }
        return u.role === cleanParams.role;
      });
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

  ensureUserInRegistry: (userObj = {}) => {
    const uname = String(userObj.username || '').trim();
    if (!uname) return;
    const role = userObj.role || 'operator';
    if (role === 'admin') return;

    const registry = getLocalRegistry();
    const idx = registry.findIndex(
      (u) => u.username?.toLowerCase() === uname.toLowerCase()
    );
    if (idx >= 0) {
      registry[idx] = {
        ...registry[idx],
        ...(userObj.id ? { id: userObj.id } : {}),
        role: registry[idx].role || role,
        approval_status: 'approved',
        is_active: true,
      };
    } else {
      registry.push({
        id: userObj.id || Date.now(),
        username: uname,
        first_name: userObj.first_name || uname,
        last_name: userObj.last_name || '',
        phone_number: userObj.phone_number || '',
        role,
        region: normalizeRegionKey(userObj.region || 'tashkent_sh'),
        approval_status: 'approved',
        is_active: true,
        created_at: new Date().toISOString(),
      });
    }
    saveLocalRegistry(registry);
  },

  syncUsersFromOrders: (orders = []) => {
    if (!Array.isArray(orders) || orders.length === 0) return;
    const registry = getLocalRegistry();
    let changed = false;
    const byUsername = new Set(
      registry.map((u) => (u.username || '').toLowerCase()).filter(Boolean)
    );

    orders.forEach((o) => {
      const opUsername = o.operator_username || (o.operator ? `operator_${o.operator}` : null);
      if (opUsername && !byUsername.has(String(opUsername).toLowerCase())) {
        byUsername.add(String(opUsername).toLowerCase());
        registry.push({
          id: o.operator || Date.now() + Math.floor(Math.random() * 1000),
          username: String(opUsername),
          first_name: o.operator_username || `Operator #${o.operator}`,
          last_name: '',
          phone_number: '',
          role: 'operator',
          region: 'tashkent_sh',
          approval_status: 'approved',
          is_active: true,
          created_at: o.created_at || new Date().toISOString(),
        });
        changed = true;
      }

      const courUsername = o.courier_username || (o.courier ? `kuryer_${o.courier}` : null);
      if (courUsername && !byUsername.has(String(courUsername).toLowerCase())) {
        byUsername.add(String(courUsername).toLowerCase());
        registry.push({
          id: o.courier || Date.now() + Math.floor(Math.random() * 1000),
          username: String(courUsername),
          first_name: o.courier_username || `Kuryer #${o.courier}`,
          last_name: '',
          phone_number: '',
          role: 'courier',
          region: 'tashkent_sh',
          approval_status: 'approved',
          is_active: true,
          created_at: o.created_at || new Date().toISOString(),
        });
        changed = true;
      }
    });

    if (changed) {
      saveLocalRegistry(registry);
    }
  },

  // Foydalanuvchini tasdiqlash: POST /api/users/<id>/approve/
  approveUser: async (user) => {
    const id = typeof user === 'object' ? user.id || user.pk : user;
    const targetUsername = typeof user === 'object' ? user.username?.toLowerCase() : null;

    const approveCandidates = [
      { method: 'post', url: `/api/users/${id}/approve/`, data: { approval_status: 'approved', is_active: true } },
      { method: 'post', url: `/api/users/users/${id}/approve/`, data: { approval_status: 'approved', is_active: true } },
      { method: 'patch', url: `/api/users/${id}/`, data: { approval_status: 'approved', status: 'approved', is_active: true } },
    ];

    let backendData = null;
    for (const cand of approveCandidates) {
      try {
        const res =
          cand.method === 'post'
            ? await api.post(cand.url, cand.data)
            : await api.patch(cand.url, cand.data);
        backendData = res.data;
        break;
      } catch (err) {
        if (err.response?.status === 404 || err.response?.status === 405) {
          continue;
        }
      }
    }

    const registry = getLocalRegistry();
    let found = false;
    const updated = registry.map((u) => {
      if (
        String(u.id) === String(id) ||
        (targetUsername && u.username?.toLowerCase() === targetUsername)
      ) {
        found = true;
        return {
          ...u,
          approval_status: 'approved',
          status: 'approved',
          _adminDecision: 'approved',
          is_active: true,
        };
      }
      return u;
    });

    if (!found && typeof user === 'object' && user.username) {
      updated.unshift({
        ...user,
        id: id || Date.now(),
        approval_status: 'approved',
        status: 'approved',
        _adminDecision: 'approved',
        is_active: true,
      });
    }
    saveLocalRegistry(updated);

    return backendData || { id, approval_status: 'approved', is_active: true };
  },

  // Foydalanuvchini rad etish: POST /api/users/<id>/reject/
  rejectUser: async (user) => {
    const id = typeof user === 'object' ? user.id || user.pk : user;
    const targetUsername = typeof user === 'object' ? user.username?.toLowerCase() : null;

    const rejectCandidates = [
      { method: 'post', url: `/api/users/${id}/reject/`, data: { approval_status: 'rejected', is_active: false } },
      { method: 'post', url: `/api/users/users/${id}/reject/`, data: { approval_status: 'rejected', is_active: false } },
      { method: 'patch', url: `/api/users/${id}/`, data: { approval_status: 'rejected', status: 'rejected', is_active: false } },
    ];

    let backendData = null;
    for (const cand of rejectCandidates) {
      try {
        const res =
          cand.method === 'post'
            ? await api.post(cand.url, cand.data)
            : await api.patch(cand.url, cand.data);
        backendData = res.data;
        break;
      } catch (err) {
        if (err.response?.status === 404 || err.response?.status === 405) {
          continue;
        }
      }
    }

    const registry = getLocalRegistry();
    let found = false;
    const updated = registry.map((u) => {
      if (
        String(u.id) === String(id) ||
        (targetUsername && u.username?.toLowerCase() === targetUsername)
      ) {
        found = true;
        return {
          ...u,
          approval_status: 'rejected',
          status: 'rejected',
          _adminDecision: 'rejected',
          is_active: false,
        };
      }
      return u;
    });

    if (!found && typeof user === 'object' && user.username) {
      updated.unshift({
        ...user,
        id: id || Date.now(),
        approval_status: 'rejected',
        status: 'rejected',
        _adminDecision: 'rejected',
        is_active: false,
      });
    }
    saveLocalRegistry(updated);

    return backendData || { id, approval_status: 'rejected', is_active: false };
  },

  findLocalUserByUsername: (username) => {
    if (!username) return null;
    const registry = getLocalRegistry();
    return (
      registry.find(
        (u) => u.username?.toLowerCase() === String(username).trim().toLowerCase()
      ) || null
    );
  },
};
