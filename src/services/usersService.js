import api from './api.js';

const STORAGE_KEY = 'lider_crm_users_registry';

const DEFAULT_SEED_USERS = [
  {
    id: 101,
    username: 'target_jamshid',
    first_name: 'Jamshid',
    last_name: 'Karimov',
    phone_number: '+998901234567',
    role: 'affiliate',
    region: 'Toshkent',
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
    region: 'Samarqand',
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
    region: "Farg'ona",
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
    return Array.isArray(parsed) ? parsed : [...DEFAULT_SEED_USERS];
  } catch {
    return [...DEFAULT_SEED_USERS];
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

export const usersService = {
  // Ro'yxatdan o'tish: POST /api/users/register/
  register: async (payload) => {
    const cleanRole = payload.role || 'affiliate';
    const requestBody = {
      username: payload.username?.trim(),
      password: payload.password,
      password2: payload.password,
      role: cleanRole,
      phone_number: payload.phone_number?.trim() || '',
      phone: payload.phone_number?.trim() || '',
      first_name: payload.first_name?.trim() || '',
      last_name: payload.last_name?.trim() || '',
      region: payload.region?.trim() || '',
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
      region: requestBody.region,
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
    const localByUsername = new Map();
    localUsers.forEach((lu) => {
      if (lu.username) {
        localByUsername.set(lu.username.toLowerCase(), lu);
      }
    });

    // Agar backenddan ro'yxat kelsa, ustuvor ravishda backend ro'yxatini qaytaramiz
    if (Array.isArray(backendUsers)) {
      let result = backendUsers.map((u) => {
        const key = (u.username || String(u.id)).toLowerCase();
        const localMatch = localByUsername.get(key);
        const resolvedStatus =
          u.approval_status ||
          localMatch?.approval_status ||
          (u.is_active === false ? 'pending' : 'approved');

        return {
          ...localMatch,
          ...u,
          approval_status: resolvedStatus,
        };
      });

      if (cleanParams.role) {
        result = result.filter((u) => {
          if (cleanParams.role === 'operator') {
            return u.role === 'operator' || u.role === 'oprator';
          }
          return u.role === cleanParams.role;
        });
      }

      if (cleanParams.approval_status) {
        result = result.filter((u) => u.approval_status === cleanParams.approval_status);
      }

      return result;
    }

    // Fallback (agar backend /api/users/ 404 qaytarsa)
    let result = [...localUsers];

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
        return { ...u, approval_status: 'approved', is_active: true };
      }
      return u;
    });

    if (!found && typeof user === 'object' && user.username) {
      updated.unshift({
        ...user,
        id: id || Date.now(),
        approval_status: 'approved',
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
        return { ...u, approval_status: 'rejected', is_active: false };
      }
      return u;
    });

    if (!found && typeof user === 'object' && user.username) {
      updated.unshift({
        ...user,
        id: id || Date.now(),
        approval_status: 'rejected',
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
