import api, { publicApi } from './api.js';

const LEGACY_PRODUCT_STORAGE_KEYS = [
  'lider_crm_local_streams',
  'lider_crm_deleted_streams',
  'lider_crm_stream_product_map',
  'lider_crm_stream_views_map',
  'lider_crm_stream_visit_ts',
  'lider_crm_products_full_cache',
  'lider_crm_products_price_map',
  'lider_crm_orders_cache',
  'lider_crm_sync_signal',
];

function clearLegacyProductLocalStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      LEGACY_PRODUCT_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    }
  } catch {
    // ignore storage errors
  }
}

clearLegacyProductLocalStorage();

let memoryProductsList = [];
let memoryProductsMap = {};
let memoryStreamsList = [];
let memoryStreamProductMap = {};

let streamsBroadcastChannel = null;

function getStreamsBroadcastChannel() {
  if (streamsBroadcastChannel) return streamsBroadcastChannel;
  try {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      streamsBroadcastChannel = new BroadcastChannel('lider_crm_streams_channel');
      streamsBroadcastChannel.onmessage = () => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('streams:updated'));
        }
      };
    }
  } catch {
    // ignore
  }
  return streamsBroadcastChannel;
}

getStreamsBroadcastChannel();

function emitStreamsUpdatedSignal() {
  try {
    const ch = getStreamsBroadcastChannel();
    if (ch) {
      ch.postMessage({ type: 'streams:updated', ts: Date.now() });
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('streams:updated'));
    }
  } catch {
    // ignore
  }
}

function extractProductId(rawProd) {
  if (rawProd && typeof rawProd === 'object') {
    const id = rawProd.id ?? rawProd.pk;
    const num = Number(id);
    return id !== undefined && id !== null && !Number.isNaN(num) && num > 0 ? num : null;
  }
  if (rawProd !== undefined && rawProd !== null && rawProd !== '' && rawProd !== false) {
    const num = Number(rawProd);
    return !Number.isNaN(num) && num > 0 ? num : null;
  }
  return null;
}

export function getCachedProductsList() {
  return memoryProductsList;
}

function updateMemoryProducts(list) {
  if (!Array.isArray(list)) return;
  memoryProductsList = list;
  const nextMap = { ...memoryProductsMap };
  list.forEach((p) => {
    const pid = p?.id ?? p?.pk;
    if (pid) {
      nextMap[String(pid)] = {
        id: Number(pid),
        pk: Number(pid),
        price: parseFloat(p.price) || 0,
        edvirtiser_share:
          parseFloat(
            p.edvirtiser_share ??
              p.affiliate_reward ??
              p.advertiser_share ??
              p.targetolog_share
          ) || 0,
        name_uz: p.name_uz || p.name || '',
        image: p.image || null,
        images: Array.isArray(p.images) ? p.images : [],
        category: p.category || null,
      };
    }
  });
  memoryProductsMap = nextMap;
}

function findProductInfoById(productId) {
  if (!productId) return null;
  const found = memoryProductsList.find(
    (p) => String(p?.id ?? p?.pk) === String(productId)
  );
  if (found) return found;
  return memoryProductsMap[String(productId)] || null;
}

export function getMappedProductForStream(streamId) {
  if (streamId === undefined || streamId === null || streamId === '') return null;
  return memoryStreamProductMap[String(streamId)] || null;
}

export function getStreamMetadataById(streamId) {
  if (streamId === undefined || streamId === null || streamId === '') return null;
  const found = memoryStreamsList.find(
    (s) => String(s?.id ?? s?.pk) === String(streamId)
  );
  return found || null;
}

function normalizeStreamObject(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = raw.id ?? raw.pk;
  if (id === undefined || id === null) return null;

  const productId =
    extractProductId(raw.product) ||
    extractProductId(raw.product_id) ||
    extractProductId(raw.offer) ||
    null;

  if (productId) {
    memoryStreamProductMap[String(id)] = productId;
  }

  const prodInfo = productId ? findProductInfoById(productId) : null;

  const rawProdName =
    raw.product_name ||
    (raw.product && typeof raw.product === 'object'
      ? raw.product.name_uz || raw.product.name
      : null) ||
    prodInfo?.name_uz ||
    prodInfo?.name ||
    (productId ? `Mahsulot #${productId}` : '');

  const rawOwner =
    raw.affiliate_username ||
    raw.owner_username ||
    raw.user_username ||
    raw.username ||
    (raw.owner && typeof raw.owner === 'object' ? raw.owner.username : null) ||
    (raw.user && typeof raw.user === 'object' ? raw.user.username : null) ||
    '';

  // FAQAT backenddan qaytgan real stream.views qiymatini olamiz
  const rawViews = Number(raw.views ?? 0);
  const realViews = Number.isNaN(rawViews) ? 0 : rawViews;
  const ordersCount = Number(raw.orders_count ?? raw.product_count ?? 0) || 0;

  return {
    ...raw,
    id,
    pk: id,
    name: String(raw.name || `Oqim #${id}`).trim(),
    product: productId,
    product_name: rawProdName,
    username: rawOwner,
    owner_username: rawOwner,
    affiliate_username: rawOwner,
    views: realViews,
    visits_count: realViews,
    orders_count: ordersCount,
    created_at: raw.created_at || null,
  };
}

export function getShareableOrigin() {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5173';
}

export function buildStreamReferralLink(streamId, productId = null) {
  const origin = getShareableOrigin();
  const validPid = extractProductId(productId) || getMappedProductForStream(streamId);
  if (validPid) {
    return `${origin}/product/${validPid}?stream=${streamId}`;
  }
  return `${origin}/?stream=${streamId}`;
}

function extractArrayFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  return null;
}

const inFlightVisitPromises = new Map();

export const productsService = {
  // Kategoriyalar ro'yxatini olish (GET /api/products/categories/)
  getCategories: async () => {
    const response = await publicApi.get('/api/products/categories/');
    return response.data;
  },

  // Bitta kategoriyani ID orqali olish (GET /api/products/categories/{id}/)
  getCategoryById: async (id) => {
    const response = await publicApi.get(`/api/products/categories/${id}/`);
    return response.data;
  },

  // Mahsulotlar ro'yxatini faqat backenddan olish (GET /api/products/products/ yoki /api/products/)
  getProducts: async () => {
    try {
      const response = await publicApi.get('/api/products/products/');
      const list = extractArrayFromResponse(response.data);
      if (Array.isArray(list)) {
        updateMemoryProducts(list);
        return list;
      }
    } catch (err) {
      if (err.response?.status !== 404) {
        throw err;
      }
    }
    const fallbackRes = await publicApi.get('/api/products/');
    const fallbackList = extractArrayFromResponse(fallbackRes.data) || [];
    updateMemoryProducts(fallbackList);
    return fallbackList;
  },

  // Bitta mahsulotni ID orqali faqat backenddan olish (GET /api/products/products/{id}/ yoki /api/products/{id}/)
  getProductById: async (id) => {
    try {
      const response = await publicApi.get(`/api/products/products/${id}/`);
      return response.data;
    } catch (err) {
      if (err.response?.status === 404) {
        const fallbackRes = await publicApi.get(`/api/products/${id}/`);
        return fallbackRes.data;
      }
      throw err;
    }
  },

  // Yangi mahsulot yaratish (POST /api/products/ yoki /api/products/products/ - multipart/form-data)
  createProduct: async (formData) => {
    const endpoints = ['/api/products/', '/api/products/products/'];
    let lastError = null;

    for (const endpoint of endpoints) {
      try {
        const response = await api.post(endpoint, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000,
        });
        const created = response.data;
        if (created && typeof created === 'object' && (created.id ?? created.pk)) {
          const nextList = [
            created,
            ...memoryProductsList.filter(
              (p) => String(p?.id ?? p?.pk) !== String(created.id ?? created.pk)
            ),
          ];
          updateMemoryProducts(nextList);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('products:updated'));
        }
        return created;
      } catch (err) {
        lastError = err;
        const status = err.response?.status;
        if (status === 404 || status === 405) {
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error("Mahsulot qo'shish endpointi topilmadi");
  },

  // Reklama oqimlari ro'yxatini faqat backenddan olish (GET /api/products/stream/)
  getStreams: async () => {
    const response = await api.get('/api/products/stream/');
    const rawList = Array.isArray(response.data)
      ? response.data
      : response.data?.results || [];

    const normalizedList = rawList
      .map((item) => normalizeStreamObject(item))
      .filter(Boolean)
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

    memoryStreamsList = normalizedList;
    return normalizedList;
  },

  // Yangi reklama oqimi yaratish (POST /api/products/stream/)
  createStream: async (payload) => {
    const productId = extractProductId(payload.product);
    const body = {
      name: String(payload.name || '').trim(),
      product: productId,
    };

    const response = await api.post('/api/products/stream/', body);
    const created = normalizeStreamObject(response.data);

    if (created) {
      memoryStreamsList = [
        created,
        ...memoryStreamsList.filter((s) => String(s.id) !== String(created.id)),
      ];
    }

    emitStreamsUpdatedSignal();
    return created || response.data;
  },

  // Reklama oqimini o'chirish (DELETE /api/products/stream/{id}/)
  deleteStream: async (id) => {
    await api.delete(`/api/products/stream/${id}/`);
    memoryStreamsList = memoryStreamsList.filter(
      (s) => String(s.id) !== String(id)
    );
    emitStreamsUpdatedSignal();
    return { deleted: true };
  },

  // Referal oqim orqali tashrifni qayd etish:
  // Frontend o'zicha localStorage da +1 qilmaydi, faqatgina POST /api/products/stream/${streamId}/visit/ ga so'rov yuboradi
  recordStreamVisit: async (streamId) => {
    if (!streamId) return null;
    const key = String(streamId);

    if (inFlightVisitPromises.has(key)) {
      return inFlightVisitPromises.get(key);
    }

    const visitPromise = (async () => {
      const response = await publicApi.post(`/api/products/stream/${streamId}/visit/`, {});
      const data = response.data;
      const pid = extractProductId(data?.product);
      if (pid) {
        memoryStreamProductMap[key] = pid;
      }
      emitStreamsUpdatedSignal();
      return data;
    })().finally(() => {
      inFlightVisitPromises.delete(key);
    });

    inFlightVisitPromises.set(key, visitPromise);
    return visitPromise;
  },

  // Oqim ID orqali biriktirilgan mahsulot ID sini aniqlash (?stream=16 orqali kirilganda)
  resolveStreamProduct: async (id) => {
    if (!id) return null;
    const mapped = getMappedProductForStream(id);
    if (mapped) return Number(mapped);

    try {
      const res = await publicApi.get(`/api/products/stream/${id}/`);
      const pid = extractProductId(res.data?.product);
      if (pid) {
        memoryStreamProductMap[String(id)] = pid;
        return pid;
      }
    } catch {
      // ignore and try getStreams if authenticated
    }

    try {
      const list = await productsService.getStreams();
      const found = (Array.isArray(list) ? list : []).find(
        (s) => String(s?.id ?? s?.pk) === String(id)
      );
      if (found?.product) {
        return Number(found.product);
      }
    } catch {
      // ignore
    }

    return null;
  },
};
