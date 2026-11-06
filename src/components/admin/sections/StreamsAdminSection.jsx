import React, { useState, useEffect } from 'react';
import {
  productsService,
  getShareableOrigin,
  getCachedProductsList,
} from '../../../services/productsService';
import { ordersService } from '../../../services/ordersService';
import { getProductImageUrl } from '../../../utils/imageUrl';
import {
  Share2,
  Plus,
  Copy,
  Check,
  Eye,
  ExternalLink,
  Trash2,
  RefreshCw,
  Search,
  Package,
  Sparkles,
  Link2,
  Loader2,
  AlertCircle,
  X,
  CheckCircle2,
  ShoppingBag,
} from 'lucide-react';

function getOrigin() {
  return getShareableOrigin();
}

export default function StreamsAdminSection({
  onSelectProduct,
  affiliatesList = [],
  defaultOpenModal = false,
}) {
  const [streams, setStreams] = useState([]);
  const [products, setProducts] = useState(() => getCachedProductsList());
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Create Stream Modal states
  const [isModalOpen, setIsModalOpen] = useState(Boolean(defaultOpenModal));
  const [selectedProductId, setSelectedProductId] = useState(() => {
    const initial = getCachedProductsList();
    return initial.length > 0 ? String(initial[0].id ?? initial[0].pk) : '';
  });
  const [selectedAffiliate, setSelectedAffiliate] = useState('');
  const [streamName, setStreamName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdStream, setCreatedStream] = useState(null);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [streamsData, productsData, ordersData] = await Promise.all([
        productsService.getStreams().catch(() => []),
        productsService.getProducts().catch(() => []),
        ordersService.getOrders().catch(() => []),
      ]);
      const streamList = Array.isArray(streamsData)
        ? streamsData
        : streamsData?.results || [];
      const prodList = Array.isArray(productsData)
        ? productsData
        : productsData?.results || [];
      const orderList = Array.isArray(ordersData)
        ? ordersData
        : ordersData?.results || [];

      setStreams(streamList);
      setOrders(orderList);

      const finalProducts =
        prodList.length > 0 ? prodList : getCachedProductsList();
      if (finalProducts.length > 0) {
        setProducts(finalProducts);
        setSelectedProductId((prev) =>
          prev || String(finalProducts[0].id ?? finalProducts[0].pk)
        );
      }
    } catch (err) {
      console.error('Streams fetch error:', err);
      setError("Reklama oqimlarini yuklashda xatolik yuz berdi.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (defaultOpenModal) {
      setIsModalOpen(true);
    }
  }, [defaultOpenModal]);

  useEffect(() => {
    const handleSync = () => fetchData(true);
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_sync_signal' || e.key === 'lider_crm_order_overrides') {
        fetchData(true);
      }
    };
    window.addEventListener('streams:updated', handleSync);
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('streams:updated', handleSync);
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  const productMap = React.useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const pid = p.id ?? p.pk;
      if (pid !== undefined && pid !== null) {
        map[pid] = p;
        map[String(pid)] = p;
      }
    });
    return map;
  }, [products]);

  const ordersByStream = React.useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      const sid =
        o?.stream && typeof o.stream === 'object'
          ? o.stream.id ?? o.stream.pk
          : o?.stream;
      if (sid !== undefined && sid !== null && sid !== '') {
        const key = String(sid);
        map[key] = (map[key] || 0) + 1;
      }
    });
    return map;
  }, [orders]);

  const resolveProductForStream = (stream) => {
    const rawPid =
      stream?.product && typeof stream.product === 'object'
        ? stream.product.id ?? stream.product.pk
        : stream?.product;
    if (rawPid && productMap[rawPid]) {
      return productMap[rawPid];
    }
    if (stream?.product_name) {
      const lower = String(stream.product_name).trim().toLowerCase();
      const byName = products.find(
        (p) => String(p.name_uz || '').trim().toLowerCase() === lower
      );
      if (byName) return byName;
    }
    return products[0] || null;
  };

  const buildReferralUrl = (stream) => {
    const origin = getOrigin();
    const sid = stream?.id ?? stream?.pk;
    const resolvedProd = resolveProductForStream(stream);
    const pid =
      (stream?.product && typeof stream.product === 'object'
        ? stream.product.id ?? stream.product.pk
        : stream?.product) ||
      resolvedProd?.id ||
      resolvedProd?.pk;
    if (pid) {
      return `${origin}/product/${pid}?stream=${sid}`;
    }
    return `${origin}/?stream=${sid}`;
  };

  const buildProductReferralUrl = (stream) => {
    return buildReferralUrl(stream);
  };

  const handleStreamVisitClick = (streamId) => {
    if (!streamId) return;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('active_stream_id', String(streamId));
    }
    productsService
      .recordStreamVisit(streamId)
      .then(() => {
        fetchData(true);
      })
      .catch(() => null);
  };

  const handleCopyLink = async (key, url) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('textarea');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedId(key);
      setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 2500);
    } catch (err) {
      console.error('Clipboard copy error:', err);
    }
  };

  const handleOpenCreateModal = () => {
    setCreateError('');
    setCreatedStream(null);
    setStreamName('');
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(String(products[0].id ?? products[0].pk));
    }
    if (!selectedAffiliate && affiliatesList.length > 0) {
      const approvedAff =
        affiliatesList.find((a) => a.approvalStatus === 'approved') ||
        affiliatesList[0];
      setSelectedAffiliate(approvedAff?.username || '');
    }
    setIsModalOpen(true);
  };

  const handleCreateStream = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!selectedProductId) {
      setCreateError('Iltimos, mahsulotni tanlang!');
      return;
    }

    const trimmedName = streamName.trim();
    if (!trimmedName) {
      setCreateError('Iltimos, oqim nomini kiriting!');
      return;
    }

    setCreating(true);
    try {
      const prodObj = productMap[selectedProductId] || productMap[Number(selectedProductId)];
      const newStream = await productsService.createStream({
        name: trimmedName,
        product: Number(selectedProductId),
        product_name: prodObj?.name_uz,
        ...(selectedAffiliate ? { affiliate_username: selectedAffiliate } : {}),
      });

      const streamId = newStream?.id ?? newStream?.pk;
      const enriched = {
        ...newStream,
        id: streamId,
        pk: streamId,
        product: Number(selectedProductId),
        product_name:
          prodObj?.name_uz || newStream?.product_name || `Mahsulot #${selectedProductId}`,
        views: newStream?.views ?? newStream?.visits_count ?? 0,
      };

      setCreatedStream(enriched);
      setStreamName('');
      setStreams((prev) => {
        const filtered = prev.filter(
          (s) => String(s.id ?? s.pk) !== String(enriched.id)
        );
        return [enriched, ...filtered];
      });
      await fetchData(true);
    } catch (err) {
      console.error('Create stream error:', err);
      const data = err.response?.data;
      const msg =
        data?.detail ||
        data?.name?.[0] ||
        data?.product?.[0] ||
        (typeof data === 'object' ? JSON.stringify(data) : null) ||
        "Oqim yaratishda xatolik yuz berdi.";
      setCreateError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteStream = async (streamId) => {
    setDeletingId(streamId);
    try {
      await productsService.deleteStream(streamId);
      setStreams((prev) => prev.filter((s) => s.id !== streamId));
    } catch (err) {
      console.error('Delete stream error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredStreams = streams.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const prod = resolveProductForStream(s);
    const prodName = prod?.name_uz || s.product_name || '';
    return (
      String(s.name || '').toLowerCase().includes(q) ||
      String(prodName).toLowerCase().includes(q) ||
      String(s.id).includes(q)
    );
  });

  const totalViews = streams.reduce((sum, s) => {
    const sOrders = Math.max(
      Number(s.orders_count || 0),
      ordersByStream[String(s.id ?? s.pk)] || 0
    );
    const sViews = Math.max(
      Number(s.views ?? s.visits_count ?? 0),
      sOrders
    );
    return sum + sViews;
  }, 0);

  const totalStreamOrders = streams.reduce((sum, s) => {
    const sOrders = Math.max(
      Number(s.orders_count || 0),
      ordersByStream[String(s.id ?? s.pk)] || 0
    );
    return sum + sOrders;
  }, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20 shrink-0">
            <Share2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Reklama oqimlari (Streams)
            </h2>
            <p className="text-xs text-slate-500">
              Shaxsiy referal oqimlaringiz, ko&apos;rishlar statistikasi va maxsus ssilkalar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Oqim yoki mahsulot qidirish..."
              className="w-full sm:w-64 pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <button
            type="button"
            onClick={() => fetchData(false)}
            title="Yangilash"
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-slate-900 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Yangi oqim yaratish</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950 text-white p-5 rounded-3xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Jami Oqimlar
            </span>
            <p className="text-3xl font-black mt-1">{streams.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Faol referal ssilkalar</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <Link2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Jami Ko&apos;rishlar (Clicks)
            </span>
            <p className="text-3xl font-black text-slate-900 mt-1">
              {totalViews.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Oqimlar bo&apos;yicha o&apos;tishlar</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Oqim Buyurtmalari
            </span>
            <p className="text-3xl font-black text-purple-600 mt-1">
              {totalStreamOrders.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Oqim orqali kelgan mahsulotlar</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Mavjud Mahsulotlar
            </span>
            <p className="text-3xl font-black text-emerald-600 mt-1">{products.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Oqim ochishga tayyor tovarlar</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Streams Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">
            Reklama oqimlari yuklanmoqda...
          </p>
        </div>
      ) : filteredStreams.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <Share2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-slate-900">
              {searchQuery ? 'Qidiruv bo\'yicha oqim topilmadi' : 'Hozircha reklama oqimlari yo\'q'}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Mahsulot tanlab yangi reklama oqimi yarating va maxsus referal ssilkani reklama kanallaringizda ulashing.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-5 py-3 bg-emerald-600 hover:bg-slate-900 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Yangi oqim yaratish</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStreams.map((stream) => {
            const prod = resolveProductForStream(stream);
            const resolvedProductId =
              stream.product || prod?.id || prod?.pk || null;
            const productName =
              prod?.name_uz ||
              stream.product_name ||
              (resolvedProductId ? `Mahsulot #${resolvedProductId}` : 'Mahsulot');
            const streamOrdersCount = Math.max(
              Number(stream.orders_count || 0),
              ordersByStream[String(stream.id ?? stream.pk)] || 0
            );
            const viewsCount = Math.max(
              Number(stream.views ?? stream.visits_count ?? 0),
              streamOrdersCount
            );
            const referralLink = buildReferralUrl(stream);
            const productReferralLink = buildProductReferralUrl(stream);
            const prodImg = getProductImageUrl(prod?.image);
            const isCopiedMain = copiedId === `main_${stream.id}`;
            const isCopiedProd = copiedId === `prod_${stream.id}`;

            return (
              <div
                key={stream.id}
                className="bg-white rounded-3xl border border-slate-200/90 hover:border-emerald-500/60 shadow-2xs hover:shadow-xl transition-all p-5 flex flex-col justify-between space-y-5"
              >
                {/* Top: Stream Name + Views & Orders Badges */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-emerald-400 font-extrabold text-[10px]">
                          OQIM #{stream.id}
                        </span>
                        {(stream.affiliate_username || stream.owner_username || stream.username) && (
                          <span className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 font-bold text-[10px]">
                            @{stream.affiliate_username || stream.owner_username || stream.username}
                          </span>
                        )}
                        {stream.created_at && (
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(stream.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 truncate">
                        {stream.name}
                      </h3>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span className="text-xs font-black">{viewsCount.toLocaleString()}</span>
                        <span className="text-[10px] font-bold">ko&apos;rish</span>
                      </div>
                      <div className="flex items-center space-x-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                        <ShoppingBag className="w-3 h-3 text-emerald-600" />
                        <span>{streamOrdersCount} ta buyurtma</span>
                      </div>
                    </div>
                  </div>

                  {/* Product Card Preview inside Stream */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        {prodImg ? (
                          <img
                            src={prodImg}
                            alt={productName}
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-emerald-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Biriktirilgan Mahsulot #{resolvedProductId || 1}
                        </span>
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {productName}
                        </p>
                        {prod && (
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                            <span className="font-bold text-slate-700">
                              ${Number(prod.price).toLocaleString()}
                            </span>
                            {Number(prod.edvirtiser_share) > 0 && (
                              <span className="font-extrabold text-amber-600">
                                • Ulush: ${Number(prod.edvirtiser_share).toLocaleString()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {resolvedProductId && onSelectProduct && (
                      <button
                        type="button"
                        onClick={() => {
                          handleStreamVisitClick(stream.id);
                          onSelectProduct(resolvedProductId, stream.id);
                        }}
                        title="Mahsulotni ko'rish"
                        className="p-2 rounded-xl bg-white hover:bg-emerald-600 text-slate-600 hover:text-white border border-slate-200 transition cursor-pointer shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Referral Link Box */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Maxsus Referal Ssilka
                      </span>
                      <a
                        href={referralLink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleStreamVisitClick(stream.id)}
                        className="text-[10px] font-bold text-emerald-600 hover:underline inline-flex items-center space-x-1"
                      >
                        <span>Ochib ko&apos;rish</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-950 rounded-2xl border border-slate-800">
                      <a
                        href={referralLink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleStreamVisitClick(stream.id)}
                        title="Referal ssilkani yangi oynada ochish"
                        className="flex-1 inline-flex items-center space-x-1.5 text-emerald-400 hover:text-emerald-300 font-mono text-xs px-2 underline underline-offset-4 decoration-emerald-500/60 hover:decoration-emerald-300 truncate transition cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                        <span className="truncate">{referralLink}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(`main_${stream.id}`, referralLink)}
                        className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 ${
                          isCopiedMain
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {isCopiedMain ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Nusxalandi!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Nusxalash</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Direct product landing link option */}
                    {resolvedProductId && (
                      <div className="flex items-center justify-between px-2 pt-0.5 text-[11px] text-slate-500">
                        <a
                          href={productReferralLink}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => handleStreamVisitClick(stream.id)}
                          className="truncate font-mono text-[10px] text-emerald-700 hover:text-emerald-600 underline underline-offset-2 inline-flex items-center space-x-1"
                        >
                          <span className="truncate">{productReferralLink}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyLink(`prod_${stream.id}`, productReferralLink)
                          }
                          className="text-[10px] font-bold text-slate-600 hover:text-emerald-600 ml-2 shrink-0 cursor-pointer"
                        >
                          {isCopiedProd ? 'Nusxalandi ✓' : 'Nusxalash'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-semibold">
                    Konversiya avtomatik hisoblanadi
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === stream.id}
                    onClick={() => handleDeleteStream(stream.id)}
                    title="Oqimni o'chirish"
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-red-600 hover:bg-red-50 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>O&apos;chirish</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: + Yangi oqim yaratish */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Yangi Reklama Oqimi Yaratish</h3>
                  <p className="text-xs text-slate-400">
                    Mahsulot tanlang va oqim nomini kiriting
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {createdStream ? (
                <div className="space-y-5">
                  <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-600/20">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900">
                        Oqim Muvaffaqiyatli Yaratildi!
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Oqim: <strong className="text-slate-900">{createdStream.name}</strong> •{' '}
                        <strong className="text-emerald-700">{createdStream.product_name}</strong>
                      </p>
                    </div>

                    <div className="text-left space-y-1.5 pt-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Tayyor Referal Ssilka:
                      </label>
                      <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-950 rounded-2xl border border-slate-800">
                        <a
                          href={buildReferralUrl(createdStream)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => handleStreamVisitClick(createdStream.id)}
                          className="flex-1 inline-flex items-center space-x-1.5 text-emerald-400 hover:text-emerald-300 font-mono text-xs px-2 underline underline-offset-4 decoration-emerald-500/60 hover:decoration-emerald-300 truncate transition cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                          <span className="truncate">{buildReferralUrl(createdStream)}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyLink(
                              `modal_${createdStream.id}`,
                              buildReferralUrl(createdStream)
                            )
                          }
                          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0"
                        >
                          {copiedId === `modal_${createdStream.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Nusxalandi!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Nusxalash (Copy link)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCreatedStream(null)}
                      className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-2xl transition cursor-pointer"
                    >
                      Yana yangi oqim ochish
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 px-4 bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-2xl transition cursor-pointer"
                    >
                      Tayyor
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateStream} className="space-y-4">
                  {createError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{createError}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      1. Mahsulotni tanlang (Offer) *
                    </label>
                    <select
                      required
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white cursor-pointer"
                    >
                      <option value="">— Mahsulotni tanlang —</option>
                      {products.map((p) => (
                        <option key={p.id ?? p.pk} value={p.id ?? p.pk}>
                          #{p.id ?? p.pk} • {p.name_uz} — Narxi: ${Number(p.price).toLocaleString()} (Ulush: $
                          {Number(p.edvirtiser_share || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedProductId && productMap[selectedProductId] && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-extrabold text-slate-900">
                          {productMap[selectedProductId].name_uz}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Sotuv narxi: ${Number(productMap[selectedProductId].price).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                          Targetolog ulushi
                        </span>
                        <span className="text-sm font-black text-emerald-700">
                          ${Number(productMap[selectedProductId].edvirtiser_share || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      2. Oqim nomi (Stream name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={streamName}
                      onChange={(e) => setStreamName(e.target.value)}
                      placeholder="Masalan: Instagram Reels - Bahorgi Aksiya"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  {affiliatesList.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        3. Targetolog (Reklamachi) biriktirish
                      </label>
                      <select
                        value={selectedAffiliate}
                        onChange={(e) => setSelectedAffiliate(e.target.value)}
                        className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white cursor-pointer"
                      >
                        <option value="">— Targetologni tanlang —</option>
                        {affiliatesList.map((aff) => (
                          <option key={aff.username || aff.id} value={aff.username}>
                            {aff.username} ({aff.fullName || aff.username})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 px-4 border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-2xl transition cursor-pointer"
                    >
                      Bekor qilish
                    </button>
                    <button
                      type="submit"
                      disabled={creating}
                      className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {creating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Yaratilmoqda...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Oqim yaratish</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
