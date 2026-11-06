import api, { publicApi } from './api.js';
import { decodeJwtPayload, getAuthItem } from '../utils/authStorage.js';

const LOCAL_STREAMS_KEY = 'lider_crm_local_streams';
const DELETED_STREAMS_KEY = 'lider_crm_deleted_streams';
const STREAM_PRODUCT_MAP_KEY = 'lider_crm_stream_product_map';
const STREAM_VIEWS_MAP_KEY = 'lider_crm_stream_views_map';
const STREAM_VISIT_TS_KEY = 'lider_crm_stream_visit_ts';
const PRODUCTS_FULL_CACHE_KEY = 'lider_crm_products_full_cache';
const PRODUCTS_MAP_CACHE_KEY = 'lider_crm_products_price_map';
const ORDERS_CACHE_KEY = 'lider_crm_orders_cache';

const STREAM_ENDPOINTS = ['/api/products/stream/', '/api/products/streams/'];
const PRODUCT_ENDPOINTS = ['/api/products/products/', '/api/products/'];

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
  try {
    const raw = localStorage.getItem(PRODUCTS_FULL_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  try {
    const rawMap = localStorage.getItem(PRODUCTS_MAP_CACHE_KEY);
    if (rawMap) {
      const map = JSON.parse(rawMap) || {};
      const entries = Object.entries(map)
        .map(([id, info]) => ({
          id: Number(id),
          pk: Number(id),
          name_uz: info?.name_uz || `Mahsulot #${id}`,
          price: info?.price || 0,
          edvirtiser_share: info?.edvirtiser_share || 0,
          image: info?.image || null,
          category: info?.category || null,
          is_active: true,
        }))
        .filter((p) => p.id > 0);
      if (entries.length > 0) {
        return entries;
      }
    }
  } catch {
    // ignore
  }

  return [];
}

function setLocalJsonIfChanged(key, value) {
  try {
    const nextJson = JSON.stringify(value);
    if (localStorage.getItem(key) !== nextJson) {
      localStorage.setItem(key, nextJson);
    }
  } catch {
    // ignore storage errors
  }
}

function emitCrossTabSyncSignal() {
  try {
    localStorage.setItem('lider_crm_sync_signal', String(Date.now()));
  } catch {
    // ignore
  }
}

function saveProductsToCache(list) {
  if (!Array.isArray(list) || list.length === 0) return;
  try {
    setLocalJsonIfChanged(PRODUCTS_FULL_CACHE_KEY, list);
    const rawMap = localStorage.getItem(PRODUCTS_MAP_CACHE_KEY);
    const map = rawMap ? JSON.parse(rawMap) || {} : {};
    list.forEach((p) => {
      const pid = p?.id ?? p?.pk;
      if (pid) {
        map[String(pid)] = {
          price: parseFloat(p.price) || 0,
          edvirtiser_share: parseFloat(p.edvirtiser_share) || 0,
          name_uz: p.name_uz || p.name || '',
          image: p.image || null,
          category: p.category || null,
        };
      }
    });
    setLocalJsonIfChanged(PRODUCTS_MAP_CACHE_KEY, map);
  } catch {
    // ignore storage errors
  }
}

function findProductInfoById(productId) {
  if (!productId) return null;
  const cachedList = getCachedProductsList();
  const found = cachedList.find(
    (p) => String(p?.id ?? p?.pk) === String(productId)
  );
  if (found) return found;
  try {
    const rawMap = localStorage.getItem(PRODUCTS_MAP_CACHE_KEY);
    const map = rawMap ? JSON.parse(rawMap) || {} : {};
    return map[String(productId)] || null;
  } catch {
    return null;
  }
}

function readStreamViewsMap() {
  try {
    const raw = localStorage.getItem(STREAM_VIEWS_MAP_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStreamViewsMap(map) {
  setLocalJsonIfChanged(STREAM_VIEWS_MAP_KEY, map);
}

function getOrdersStatsByStreamMap() {
  const stats = {};
  try {
    const raw = localStorage.getItem(ORDERS_CACHE_KEY);
    const orders = raw ? JSON.parse(raw) : [];
    if (Array.isArray(orders)) {
      orders.forEach((o) => {
        const rawStream = o?.stream ?? o?.stream_id;
        const sid =
          rawStream && typeof rawStream === 'object'
            ? rawStream.id ?? rawStream.pk
            : rawStream;
        if (sid !== undefined && sid !== null && sid !== '') {
          const key = String(sid);
          if (!stats[key]) {
            stats[key] = { ordersCount: 0, productId: null, productName: '' };
          }
          stats[key].ordersCount += 1;
          const pid = extractProductId(o.product);
          if (pid && !stats[key].productId) {
            stats[key].productId = pid;
          }
          if (o.product_name && !stats[key].productName) {
            stats[key].productName = o.product_name;
          }
        }
      });
    }
  } catch {
    // ignore
  }
  return stats;
}

function isGenericProductName(name) {
  if (!name) return true;
  const trimmed = String(name).trim();
  return (
    !trimmed ||
    /^mahsulot\s*#\s*(\d+|null|undefined)$/i.test(trimmed) ||
    trimmed.toLowerCase() === 'mahsulot'
  );
}

function normalizeStreamObject(raw, fallback = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const id = raw.id ?? raw.pk ?? fallback.id ?? fallback.pk;
  if (id === undefined || id === null) return null;

  const ordersStatsMap = getOrdersStatsByStreamMap();
  const streamOrderStats = ordersStatsMap[String(id)] || {
    ordersCount: 0,
    productId: null,
    productName: '',
  };

  let productId =
    extractProductId(raw.product) ||
    extractProductId(raw.product_id) ||
    extractProductId(raw.offer) ||
    extractProductId(fallback.product) ||
    extractProductId(getMappedProductForStream(id)) ||
    streamOrderStats.productId ||
    null;

  if (!productId) {
    const cachedProds = getCachedProductsList();
    if (cachedProds.length > 0) {
      productId = extractProductId(cachedProds[0].id ?? cachedProds[0].pk);
    }
  }

  const prodInfo = productId ? findProductInfoById(productId) : null;

  const rawProdName =
    (!isGenericProductName(raw.product_name) ? raw.product_name : null) ||
    (raw.product && typeof raw.product === 'object'
      ? raw.product.name_uz || raw.product.name
      : null) ||
    (!isGenericProductName(fallback.product_name) ? fallback.product_name : null) ||
    prodInfo?.name_uz ||
    prodInfo?.name ||
    (!isGenericProductName(streamOrderStats.productName)
      ? streamOrderStats.productName
      : null) ||
    raw.product_name ||
    fallback.product_name ||
    (productId ? `Mahsulot #${productId}` : '');

  const rawOwner =
    raw.affiliate_username ||
    raw.owner_username ||
    raw.user_username ||
    raw.username ||
    (raw.owner && typeof raw.owner === 'object' ? raw.owner.username : null) ||
    (raw.user && typeof raw.user === 'object' ? raw.user.username : null) ||
    fallback.affiliate_username ||
    fallback.owner_username ||
    fallback.username ||
    '';

  const viewsMap = readStreamViewsMap();
  const mappedViews = Number(viewsMap[String(id)] || 0);
  const rawViews = Number(
    raw.views ?? raw.visits_count ?? raw.clicks ?? fallback.views ?? fallback.visits_count ?? 0
  );
  const safeRawViews = Number.isNaN(rawViews) ? 0 : rawViews;
  const ordersCount = Math.max(
    Number(raw.orders_count ?? raw.product_count ?? fallback.orders_count ?? 0) || 0,
    streamOrderStats.ordersCount
  );
  const finalViews = Math.max(safeRawViews, mappedViews, ordersCount);

  return {
    ...fallback,
    ...raw,
    id,
    pk: id,
    name: String(raw.name || fallback.name || `Oqim #${id}`).trim(),
    product: productId,
    product_name: rawProdName,
    username: rawOwner,
    owner_username: rawOwner,
    affiliate_username: rawOwner,
    views: finalViews,
    visits_count: finalViews,
    orders_count: ordersCount,
    created_at: raw.created_at || fallback.created_at || null,
  };
}

function saveStreamProductMapping(streams) {
  try {
    const raw = localStorage.getItem(STREAM_PRODUCT_MAP_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const list = Array.isArray(streams) ? streams : [streams];
    list.forEach((s) => {
      if (!s) return;
      const sid = s.id ?? s.pk;
      const pid = extractProductId(s.product);
      if (sid !== undefined && sid !== null && pid) {
        map[String(sid)] = pid;
      }
    });
    setLocalJsonIfChanged(STREAM_PRODUCT_MAP_KEY, map);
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

export function getStreamMetadataById(streamId) {
  if (streamId === undefined || streamId === null || streamId === '') return null;
  try {
    const list = readLocalStreams();
    const found = list.find((s) => String(s?.id ?? s?.pk) === String(streamId));
    return found ? normalizeStreamObject(found) : null;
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
  setLocalJsonIfChanged(LOCAL_STREAMS_KEY, list);
}

function readDeletedStreamIds() {
  try {
    const raw = localStorage.getItem(DELETED_STREAMS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function addDeletedStreamId(id) {
  try {
    const set = readDeletedStreamIds();
    set.add(String(id));
    localStorage.setItem(DELETED_STREAMS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

function isAdminLikeUsername(uname) {
  const lower = String(uname || '').trim().toLowerCase();
  return (
    lower === 'admin' ||
    lower === 'superadmin' ||
    lower === 'superuser' ||
    lower.startsWith('admin') ||
    lower.startsWith('super') ||
    lower.startsWith('ismat')
  );
}

function mergeStreamsWithLocal(backendList = []) {
  const localList = readLocalStreams();
  const deletedIds = readDeletedStreamIds();
  const viewsMap = readStreamViewsMap();
  const byId = new Map();

  localList.forEach((item) => {
    const norm = normalizeStreamObject(item);
    if (norm && !deletedIds.has(String(norm.id))) {
      byId.set(String(norm.id), norm);
    }
  });

  backendList.forEach((bItem) => {
    const rawId = bItem?.id ?? bItem?.pk;
    if (rawId === undefined || rawId === null || deletedIds.has(String(rawId))) return;
    const key = String(rawId);
    const existingLocal = byId.get(key);
    const normB = normalizeStreamObject(bItem, existingLocal || {});
    if (!normB) return;

    if (existingLocal) {
      const preferLocalOwner =
        existingLocal.username &&
        !isAdminLikeUsername(existingLocal.username) &&
        (!normB.username || isAdminLikeUsername(normB.username));

      const finalOwner = preferLocalOwner
        ? existingLocal.username
        : normB.username || existingLocal.username || '';

      const mergedViews = Math.max(
        Number(normB.views || 0),
        Number(existingLocal.views || 0),
        Number(viewsMap[key] || 0)
      );

      const merged = normalizeStreamObject(
        {
          ...existingLocal,
          ...normB,
          product: normB.product || existingLocal.product,
          product_name: !isGenericProductName(existingLocal.product_name)
            ? existingLocal.product_name
            : normB.product_name,
          username: finalOwner,
          owner_username: finalOwner,
          affiliate_username: finalOwner,
          views: mergedViews,
          visits_count: mergedViews,
        },
        existingLocal
      );
      byId.set(key, merged);
    } else {
      byId.set(key, normB);
    }
  });

  const mergedArr = Array.from(byId.values()).sort(
    (a, b) => Number(b.id || 0) - Number(a.id || 0)
  );
  writeLocalStreams(mergedArr);
  saveStreamProductMapping(mergedArr);
  return mergedArr;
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

let inFlightProductsPromise = null;
let lastProductsFetchAt = 0;
let inFlightStreamsPromise = null;
let lastStreamsFetchAt = 0;
let lastMergedStreamsMemory = null;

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

  // Mahsulotlar ro'yxatini olish (Ochiq API + Local Cache Fallback)
  getProducts: async () => {
    const now = Date.now();
    const cached = getCachedProductsList();
    if (cached.length > 0 && now - lastProductsFetchAt < 5000) {
      return cached;
    }

    if (inFlightProductsPromise) {
      return inFlightProductsPromise;
    }

    inFlightProductsPromise = (async () => {
      try {
        const response = await publicApi.get('/api/products/products/');
        lastProductsFetchAt = Date.now();
        const list = extractArrayFromResponse(response.data);
        if (list) {
          if (list.length > 0) {
            saveProductsToCache(list);
          }
          return list.length > 0 ? list : getCachedProductsList();
        }
      } catch {
        try {
          const response = await api.get('/api/products/products/');
          lastProductsFetchAt = Date.now();
          const list = extractArrayFromResponse(response.data);
          if (list) {
            if (list.length > 0) {
              saveProductsToCache(list);
            }
            return list.length > 0 ? list : getCachedProductsList();
          }
        } catch {
          // fallback to cache
        }
      } finally {
        inFlightProductsPromise = null;
      }
      return getCachedProductsList();
    })();

    return inFlightProductsPromise;
  },

  // Bitta mahsulotni ID orqali olish (Ochiq API + Cache Fallback)
  getProductById: async (id) => {
    try {
      const response = await publicApi.get(`/api/products/products/${id}/`);
      if (response.data) return response.data;
    } catch {
      try {
        const response = await api.get(`/api/products/products/${id}/`);
        if (response.data) return response.data;
      } catch {
        // fallback to cache below
      }
    }

    const cached = findProductInfoById(id);
    if (cached) return cached;
    throw new Error('Mahsulot topilmadi');
  },

  // Reklama oqimlari ro'yxatini olish (GET /api/products/stream/)
  getStreams: async (params = {}) => {
    const username = (getAuthItem('username') || '').trim().toLowerCase();
    const role = (getAuthItem('user_role') || 'affiliate').trim().toLowerCase();

    const now = Date.now();
    let mergedAll = null;

    if (lastMergedStreamsMemory && now - lastStreamsFetchAt < 2500) {
      mergedAll = mergeStreamsWithLocal(lastMergedStreamsMemory);
    } else {
      if (!inFlightStreamsPromise) {
        inFlightStreamsPromise = (async () => {
          if (getCachedProductsList().length === 0) {
            await productsService.getProducts().catch(() => []);
          }
          let backendList = [];
          try {
            const response = await api.get('/api/products/stream/');
            backendList = Array.isArray(response.data)
              ? response.data
              : response.data?.results || [];
          } catch {
            // fallback to local streams
          }
          lastMergedStreamsMemory = backendList;
          lastStreamsFetchAt = Date.now();
          return mergeStreamsWithLocal(backendList);
        })().finally(() => {
          inFlightStreamsPromise = null;
        });
      }
      mergedAll = await inFlightStreamsPromise;
    }

    if (params?.all || role === 'admin') {
      return mergedAll;
    }

    if (username) {
      const filtered = mergedAll.filter((s) => {
        const owner = String(
          s.affiliate_username || s.owner_username || s.username || ''
        )
          .trim()
          .toLowerCase();
        return (
          !owner ||
          owner === username ||
          owner === 'targetolog' ||
          isAdminLikeUsername(owner)
        );
      });
      return filtered.length > 0 ? filtered : mergedAll;
    }

    return mergedAll;
  },

  // Yangi reklama oqimi yaratish (POST /api/products/stream/)
  // payload: { name: string, product: number, product_name?: string, affiliate_username?: string }
  createStream: async (payload) => {
    const productId = extractProductId(payload.product);
    const body = {
      name: String(payload.name || '').trim(),
      product: productId,
    };

    const currentUsername =
      String(payload.affiliate_username || getAuthItem('username') || 'targetolog').trim();
    const currentRole = (getAuthItem('user_role') || 'affiliate').trim().toLowerCase();
    const isLocalSession = getAuthItem('is_approved_local_session') === 'true';

    let backendData = null;

    for (const endpoint of STREAM_ENDPOINTS) {
      try {
        const response = await api.post(endpoint, body);
        backendData = response.data;
        break;
      } catch (err) {
        const status = err.response?.status;
        if (status === 404) {
          continue;
        }
        if (status === 400) {
          const token = getAuthItem('access_token');
          const claims = token ? decodeJwtPayload(token) : null;
          const userId = claims?.user_id;
          if (userId) {
            try {
              const retryRes = await api.post(endpoint, {
                ...body,
                user: userId,
                owner: userId,
                affiliate: userId,
              });
              backendData = retryRes.data;
              break;
            } catch {
              // fallback to local stream creation below
            }
          }
        }
        break;
      }
    }

    const allLocal = readLocalStreams();
    const nextLocalId =
      allLocal.reduce((max, item) => Math.max(max, Number(item?.id ?? item?.pk) || 0), 100) + 1;
    const resolvedId = backendData?.id ?? backendData?.pk ?? nextLocalId;

    const effectiveOwner =
      payload.affiliate_username ||
      (isLocalSession || currentRole === 'affiliate'
        ? currentUsername
        : backendData?.affiliate_username ||
          backendData?.owner_username ||
          backendData?.username ||
          currentUsername);

    const prodInfo = productId ? findProductInfoById(productId) : null;
    const resolvedProdName =
      payload.product_name ||
      prodInfo?.name_uz ||
      prodInfo?.name ||
      `Mahsulot #${productId}`;

    const created = normalizeStreamObject(backendData || {}, {
      id: resolvedId,
      name: body.name,
      product: productId,
      product_name: resolvedProdName,
      username: effectiveOwner,
      owner_username: effectiveOwner,
      affiliate_username: effectiveOwner,
      views: 0,
      created_at: new Date().toISOString(),
    });

    created.product = productId;
    created.product_name = resolvedProdName;
    created.username = effectiveOwner;
    created.owner_username = effectiveOwner;
    created.affiliate_username = effectiveOwner;

    const filteredLocal = allLocal.filter(
      (item) => String(item?.id ?? item?.pk) !== String(created.id)
    );
    writeLocalStreams([created, ...filteredLocal]);
    saveStreamProductMapping(created);
    lastStreamsFetchAt = 0;
    emitCrossTabSyncSignal();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('streams:updated'));
    }

    return created;
  },

  // Reklama oqimini o'chirish (DELETE /api/products/stream/{id}/)
  deleteStream: async (id) => {
    addDeletedStreamId(id);
    const allLocal = readLocalStreams().filter(
      (s) => String(s?.id ?? s?.pk) !== String(id)
    );
    writeLocalStreams(allLocal);
    lastStreamsFetchAt = 0;
    emitCrossTabSyncSignal();

    for (const endpoint of STREAM_ENDPOINTS) {
      try {
        await api.delete(`${endpoint}${id}/`);
        break;
      } catch (err) {
        if (err.response?.status === 404) {
          continue;
        }
        break;
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('streams:updated'));
    }

    return { deleted: true };
  },

  // Referal oqim orqali tashrifni qayd etish (POST /api/products/stream/{id}/visit/)
  recordStreamVisit: async (id) => {
    if (!id) return null;
    const streamKey = String(id);

    // 1.5 soniyalik debounce: bir vaqtda ikki marta chaqirilsa (masalan StrictMode yoki link bosish + yangi tab) ikki marta yozilmasligi uchun
    try {
      const rawTs = localStorage.getItem(STREAM_VISIT_TS_KEY);
      const tsMap = rawTs ? JSON.parse(rawTs) || {} : {};
      const now = Date.now();
      if (tsMap[streamKey] && now - Number(tsMap[streamKey]) < 1500) {
        const existing = getStreamMetadataById(id);
        return existing;
      }
      tsMap[streamKey] = now;
      localStorage.setItem(STREAM_VISIT_TS_KEY, JSON.stringify(tsMap));
    } catch {
      // ignore
    }

    const viewsMap = readStreamViewsMap();
    const allLocal = readLocalStreams();
    const idx = allLocal.findIndex((s) => String(s?.id ?? s?.pk) === streamKey);

    const currentLocalViews =
      idx >= 0 ? Number(allLocal[idx].views ?? allLocal[idx].visits_count ?? 0) || 0 : 0;
    const currentMappedViews = Number(viewsMap[streamKey] || 0) || 0;
    const nextViews = Math.max(currentLocalViews, currentMappedViews) + 1;

    viewsMap[streamKey] = nextViews;
    writeStreamViewsMap(viewsMap);

    let localUpdated = null;
    if (idx >= 0) {
      localUpdated = {
        ...allLocal[idx],
        views: nextViews,
        visits_count: nextViews,
      };
      allLocal[idx] = localUpdated;
      writeLocalStreams(allLocal);
    } else {
      const mappedPid = getMappedProductForStream(streamKey);
      const prodInfo = mappedPid ? findProductInfoById(mappedPid) : null;
      localUpdated = normalizeStreamObject({
        id: Number.isNaN(Number(streamKey)) ? streamKey : Number(streamKey),
        name: `Oqim #${streamKey}`,
        product: mappedPid || null,
        product_name: prodInfo?.name_uz || '',
        views: nextViews,
        visits_count: nextViews,
      });
      if (localUpdated) {
        writeLocalStreams([localUpdated, ...allLocal]);
      }
    }

    const visitEndpoints = [
      `/api/products/stream/${id}/visit/`,
      `/api/products/streams/${id}/visit/`,
    ];

    for (const url of visitEndpoints) {
      try {
        const response = await publicApi.post(url, {});
        if (response.data?.product) {
          saveStreamProductMapping({ id, product: response.data.product });
        }
        const backendViews = Number(
          response.data?.views ?? response.data?.visits_count ?? 0
        );
        if (backendViews > nextViews) {
          viewsMap[streamKey] = backendViews;
          writeStreamViewsMap(viewsMap);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('streams:updated'));
        }
        return response.data || localUpdated;
      } catch (err) {
        if (err.response?.status === 404) {
          continue;
        }
        break;
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('streams:updated'));
    }
    return localUpdated;
  },

  // Oqim ID orqali biriktirilgan mahsulot ID sini aniqlash (?stream=16 orqali kirilganda)
  resolveStreamProduct: async (id) => {
    if (!id) return null;
    const mapped = getMappedProductForStream(id);
    if (mapped) return Number(mapped);

    const localMatch = readLocalStreams().find(
      (s) => String(s?.id ?? s?.pk) === String(id)
    );
    if (localMatch?.product) {
      saveStreamProductMapping(localMatch);
      return Number(localMatch.product);
    }

    for (const endpoint of STREAM_ENDPOINTS) {
      try {
        const res = await publicApi.get(`${endpoint}${id}/`);
        const pid = extractProductId(res.data?.product);
        if (pid) {
          saveStreamProductMapping({ id, product: pid });
          return pid;
        }
      } catch {
        // ignore
      }

      try {
        const res = await api.get(`${endpoint}${id}/`);
        const pid = extractProductId(res.data?.product);
        if (pid) {
          saveStreamProductMapping({ id, product: pid });
          return pid;
        }
      } catch {
        // ignore
      }
    }

    try {
      const list = await productsService.getStreams({ all: true });
      const found = (Array.isArray(list) ? list : []).find(
        (s) => String(s?.id ?? s?.pk) === String(id)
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
