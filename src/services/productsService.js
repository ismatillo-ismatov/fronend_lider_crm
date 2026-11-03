import api, { publicApi } from './api.js';
import { getAuthItem } from '../utils/authStorage.js';

const LOCAL_STREAMS_KEY = 'lider_crm_local_streams';
const STREAM_PRODUCT_MAP_KEY = 'lider_crm_stream_product_map';

function saveStreamProductMapping(streams) {
  try {
    const raw = localStorage.getItem(STREAM_PRODUCT_MAP_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const list = Array.isArray(streams) ? streams : [streams];
    list.forEach((s) => {
      if (s && s.id && s.product) {
        map[String(s.id)] = Number(s.product);
      }
    });
    localStorage.setItem(STREAM_PRODUCT_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getMappedProductForStream(streamId) {
  try {
    const raw = localStorage.getItem(STREAM_PRODUCT_MAP_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[String(streamId)] || null;
  } catch {
    return null;
  }
}

function readLocalStreams() {
  try {
    const raw = localStorage.getItem(LOCAL_STREAMS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStreams(list) {
  try {
    localStorage.setItem(LOCAL_STREAMS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function getShareableOrigin() {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, port } = window.location;
    // Telegram va messenjerlar "localhost" yoki "127.0.0.1" ni nuqtali TLD bo'lmagani uchun
    // bosiladigan ko'k link qilmaydi. "lvh.me" avtomatik 127.0.0.1 (localhost) ga yo'naladi
    // va Telegramda haqiqiy bosiladigan link bo'lib chiqadi!
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `${protocol}//lvh.me${port ? `:${port}` : ''}`;
    }
    return window.location.origin;
  }
  return 'http://lvh.me:5173';
}

export function buildStreamReferralLink(streamId, productId = null) {
  const origin = getShareableOrigin();
  if (productId) {
    return `${origin}/product/${productId}?stream=${streamId}`;
  }
  const mappedProd = getMappedProductForStream(streamId);
  if (mappedProd) {
    return `${origin}/product/${mappedProd}?stream=${streamId}`;
  }
  return `${origin}/?stream=${streamId}`;
}

export const productsService = {
  // Kategoriyalar ro'yxatini olish (Ochiq API)
  getCategories: async () => {
    const response = await publicApi.get('/api/products/categories/');
    return response.data;
  },

  // Bitta kategoriyani ID orqali olish (Ochiq API)
  getCategoryById: async (id) => {
    const response = await publicApi.get(`/api/products/categories/${id}/`);
    return response.data;
  },

  // Mahsulotlar ro'yxatini olish (Ochiq API)
  getProducts: async () => {
    const response = await publicApi.get('/api/products/products/');
    return response.data;
  },

  // Bitta mahsulotni ID orqali olish (Ochiq API)
  getProductById: async (id) => {
    const response = await publicApi.get(`/api/products/products/${id}/`);
    return response.data;
  },

  // Reklama oqimlari ro'yxatini olish (GET /api/products/stream/)
  getStreams: async () => {
    const username = (getAuthItem('username') || '').toLowerCase();
    try {
      const response = await api.get('/api/products/stream/');
      const backendList = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];
      saveStreamProductMapping(backendList);
      return backendList;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        const allLocal = readLocalStreams();
        saveStreamProductMapping(allLocal);
        return username
          ? allLocal.filter((s) => (s.username || '').toLowerCase() === username)
          : allLocal;
      }
      throw err;
    }
  },

  // Yangi reklama oqimi yaratish (POST /api/products/stream/)
  // payload: { name: string, product: number, product_name?: string }
  createStream: async (payload) => {
    const body = {
      name: String(payload.name || '').trim(),
      product: Number(payload.product),
    };
    try {
      const response = await api.post('/api/products/stream/', body);
      saveStreamProductMapping(response.data);
      return response.data;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        const allLocal = readLocalStreams();
        const nextId =
          allLocal.reduce((max, item) => Math.max(max, Number(item.id) || 0), 100) + 1;
        const created = {
          id: nextId,
          name: body.name,
          product: body.product,
          product_name: payload.product_name || `Mahsulot #${body.product}`,
          username: getAuthItem('username') || 'targetolog',
          views: 0,
          created_at: new Date().toISOString(),
        };
        writeLocalStreams([created, ...allLocal]);
        saveStreamProductMapping(created);
        return created;
      }
      throw err;
    }
  },

  // Reklama oqimini o'chirish (DELETE /api/products/stream/{id}/)
  deleteStream: async (id) => {
    try {
      const response = await api.delete(`/api/products/stream/${id}/`);
      return response.data;
    } catch (err) {
      if (err.response?.status === 401 && getAuthItem('is_approved_local_session') === 'true') {
        const allLocal = readLocalStreams().filter((s) => String(s.id) !== String(id));
        writeLocalStreams(allLocal);
        return { deleted: true };
      }
      throw err;
    }
  },

  // Referal oqim orqali tashrifni qayd etish (POST /api/products/stream/{id}/visit/)
  recordStreamVisit: async (id) => {
    if (!id) return null;
    try {
      const response = await publicApi.post(`/api/products/stream/${id}/visit/`, {});
      if (response.data?.product) {
        saveStreamProductMapping({ id, product: response.data.product });
      }
      return response.data;
    } catch {
      const allLocal = readLocalStreams();
      const idx = allLocal.findIndex((s) => String(s.id) === String(id));
      if (idx >= 0) {
        allLocal[idx] = {
          ...allLocal[idx],
          views: (Number(allLocal[idx].views) || 0) + 1,
        };
        writeLocalStreams(allLocal);
        return allLocal[idx];
      }
      return null;
    }
  },

  // Oqim ID orqali biriktirilgan mahsulot ID sini aniqlash (?stream=16 orqali kirilganda)
  resolveStreamProduct: async (id) => {
    if (!id) return null;
    const mapped = getMappedProductForStream(id);
    if (mapped) return Number(mapped);

    const localMatch = readLocalStreams().find((s) => String(s.id) === String(id));
    if (localMatch?.product) {
      saveStreamProductMapping(localMatch);
      return Number(localMatch.product);
    }

    try {
      const res = await publicApi.get(`/api/products/stream/${id}/`);
      if (res.data?.product) {
        saveStreamProductMapping(res.data);
        return Number(res.data.product);
      }
    } catch {
      // ignore
    }

    try {
      const res = await api.get(`/api/products/stream/${id}/`);
      if (res.data?.product) {
        saveStreamProductMapping(res.data);
        return Number(res.data.product);
      }
    } catch {
      // ignore
    }

    try {
      const list = await productsService.getStreams();
      const found = (Array.isArray(list) ? list : []).find(
        (s) => String(s.id) === String(id)
      );
      if (found?.product) {
        saveStreamProductMapping(found);
        return Number(found.product);
      }
    } catch {
      // ignore
    }

    return null;
  },
};
