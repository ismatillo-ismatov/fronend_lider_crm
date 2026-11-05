import React, { useState, useEffect } from 'react';
import {
  productsService,
  getShareableOrigin,
  getCachedProductsList,
} from '../../../services/productsService';
import { getProductImageUrl } from '../../../utils/imageUrl';
import {
  Boxes,
  Search,
  Package,
  CheckCircle,
  XCircle,
  RefreshCw,
  Loader2,
  ExternalLink,
  Share2,
  Copy,
  Check,
  Sparkles,
  LayoutGrid,
  List,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react';

function getOrigin() {
  return getShareableOrigin();
}

export default function ProductsAdminSection({ onSelectProduct, onGoToStreams }) {
  const [products, setProducts] = useState(() => getCachedProductsList());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // Quick Stream creation states per product
  const [creatingProductId, setCreatingProductId] = useState(null);
  const [createdStreamsByProduct, setCreatedStreamsByProduct] = useState({});
  const [latestCreatedStream, setLatestCreatedStream] = useState(null);
  const [streamError, setStreamError] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const [data, streamsData] = await Promise.all([
        productsService.getProducts(),
        productsService.getStreams().catch(() => []),
      ]);
      const prodList = Array.isArray(data) ? data : data?.results || [];
      setProducts(prodList);

      const streamList = Array.isArray(streamsData)
        ? streamsData
        : streamsData?.results || [];
      if (streamList.length > 0) {
        setCreatedStreamsByProduct((prev) => {
          const next = { ...prev };
          streamList.forEach((s) => {
            const sid = s?.id ?? s?.pk;
            const pid =
              s?.product && typeof s.product === 'object'
                ? s.product.id ?? s.product.pk
                : s?.product;
            if (sid && pid && !next[pid]) {
              next[pid] = {
                ...s,
                id: sid,
                product: pid,
                referralUrl: `${getOrigin()}/product/${pid}?stream=${sid}`,
              };
            }
          });
          return next;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const buildReferralUrl = (streamId, productId) => {
    if (productId) {
      return `${getOrigin()}/product/${productId}?stream=${streamId}`;
    }
    return `${getOrigin()}/?stream=${streamId}`;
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
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2500);
    } catch (err) {
      console.error('Copy error:', err);
    }
  };

  const handleQuickCreateStream = async (prod) => {
    setStreamError('');
    setCreatingProductId(prod.id);
    try {
      const streamTitle = `${prod.name_uz} - Oqim`;
      const created = await productsService.createStream({
        name: streamTitle,
        product: prod.id,
        product_name: prod.name_uz,
      });

      const sid = created?.id ?? created?.pk;
      const streamObj = {
        ...created,
        id: sid,
        product: prod.id,
        product_name: created?.product_name || prod.name_uz,
        referralUrl: buildReferralUrl(sid, prod.id),
      };

      setCreatedStreamsByProduct((prev) => ({
        ...prev,
        [prod.id]: streamObj,
      }));
      setLatestCreatedStream(streamObj);
    } catch (err) {
      console.error('Quick stream create error:', err);
      const data = err.response?.data;
      const msg =
        data?.detail ||
        data?.name?.[0] ||
        data?.product?.[0] ||
        (typeof data === 'object' ? JSON.stringify(data) : null) ||
        "Oqim yaratishda xatolik yuz berdi.";
      setStreamError(msg);
    } finally {
      setCreatingProductId(null);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name_uz?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category?.name_uz?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Offerlar Katalogi va Mahsulotlar
            </h2>
            <p className="text-xs text-slate-500">
              Barcha faol tovarlar, sotuv narxlari, targetolog ulushi (`edvirtiser_share`) va 1-bosishda oqim yaratish
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mahsulot qidirish..."
              className="pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Kartochkalar ko'rinishi"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Jadval ko'rinishi"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={fetchProducts}
            title="Yangilash"
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {streamError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{streamError}</span>
          </div>
          <button
            type="button"
            onClick={() => setStreamError('')}
            className="p-1 text-red-500 hover:text-red-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ready Referral Link Banner when "Oqim yaratish" is clicked */}
      {latestCreatedStream && (
        <div className="p-5 bg-slate-950 text-white rounded-3xl border border-emerald-500/40 shadow-xl space-y-3 animate-in fade-in duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block">
                  Yangi Reklama Oqimi Tayyor • #{latestCreatedStream.id}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {latestCreatedStream.product_name} uchun maxsus referal ssilka yaratildi!
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLatestCreatedStream(null)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <div className="flex-1 flex items-center bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5">
              <a
                href={latestCreatedStream.referralUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  productsService.recordStreamVisit(latestCreatedStream.id).catch(() => null);
                }}
                className="w-full inline-flex items-center space-x-2 text-emerald-400 hover:text-emerald-300 font-mono text-xs sm:text-sm font-bold underline underline-offset-4 decoration-emerald-500/60 hover:decoration-emerald-300 truncate transition cursor-pointer"
              >
                <span className="truncate">{latestCreatedStream.referralUrl}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyLink(
                    `banner_${latestCreatedStream.id}`,
                    latestCreatedStream.referralUrl
                  )
                }
                className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-2xl transition cursor-pointer"
              >
                {copiedKey === `banner_${latestCreatedStream.id}` ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Nusxalandi!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Nusxalash (Copy link)</span>
                  </>
                )}
              </button>

              {onGoToStreams && (
                <button
                  type="button"
                  onClick={onGoToStreams}
                  className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-2xl border border-slate-700 transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Barcha oqimlar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 py-16 flex flex-col items-center justify-center space-y-2">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Offerlar yuklanmoqda...</p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((prod) => {
            const img = getProductImageUrl(prod.image);
            const createdStream = createdStreamsByProduct[prod.id];
            const isCreating = creatingProductId === prod.id;
            const isCopied = copiedKey === `card_${prod.id}`;

            return (
              <div
                key={prod.id}
                className="bg-white rounded-3xl border border-slate-200/90 hover:border-emerald-500/60 shadow-2xs hover:shadow-xl transition-all flex flex-col justify-between overflow-hidden group"
              >
                <div>
                  {/* Image Box */}
                  <div className="relative h-52 bg-[#f8fafc] border-b border-slate-100 flex items-center justify-center p-5 overflow-hidden">
                    {img ? (
                      <img
                        src={img}
                        alt={prod.name_uz}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Package className="w-12 h-12 text-slate-300" />
                    )}

                    <div className="absolute top-3 left-3 flex items-center space-x-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-slate-900/85 text-white font-bold text-[10px]">
                        {prod.category?.name_uz || 'Offer'}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      {prod.is_active ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 font-bold text-[10px]">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Faol</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 font-bold text-[10px]">
                          <XCircle className="w-3 h-3" />
                          <span>Nofaol</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-4">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        OFFER #{prod.id}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900 line-clamp-1 mt-0.5">
                        {prod.name_uz}
                      </h3>
                      {prod.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                          {prod.description}
                        </p>
                      )}
                    </div>

                    {/* Price & Targetolog Share Box */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Sotuv narxi
                        </span>
                        <span className="text-base font-black text-slate-900">
                          ${Number(prod.price).toLocaleString()}
                        </span>
                      </div>
                      <div className="border-l border-slate-200 pl-2.5">
                        <span className="text-[10px] font-bold text-amber-600 uppercase flex items-center space-x-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Targetolog ulushi</span>
                        </span>
                        <span className="text-base font-black text-emerald-600">
                          ${Number(prod.edvirtiser_share || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* If stream was created for this card, show ready referral link right on card */}
                    {createdStream && (
                      <div className="p-3 rounded-2xl bg-slate-950 text-white space-y-2 border border-emerald-500/40">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-emerald-400 uppercase">
                            Tayyor Referal Link (#{createdStream.id})
                          </span>
                          <a
                            href={createdStream.referralUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              productsService.recordStreamVisit(createdStream.id).catch(() => null);
                            }}
                            className="text-slate-300 hover:text-white underline"
                          >
                            Ochish
                          </a>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={createdStream.referralUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              productsService.recordStreamVisit(createdStream.id).catch(() => null);
                            }}
                            className="flex-1 bg-slate-900 text-emerald-300 hover:text-emerald-200 font-mono text-[11px] px-2.5 py-1.5 rounded-xl border border-slate-800 underline underline-offset-2 truncate inline-flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <span className="truncate">{createdStream.referralUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyLink(`card_${prod.id}`, createdStream.referralUrl)
                            }
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-extrabold transition cursor-pointer shrink-0 flex items-center space-x-1"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Nusxalandi</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Nusxalash</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="px-5 pb-5 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => handleQuickCreateStream(prod)}
                    className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Yaratilmoqda...</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Oqim yaratish</span>
                      </>
                    )}
                  </button>

                  {onSelectProduct && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && createdStream?.id) {
                          sessionStorage.setItem('active_stream_id', String(createdStream.id));
                          productsService.recordStreamVisit(createdStream.id).catch(() => null);
                        }
                        onSelectProduct(prod.id, createdStream?.id);
                      }}
                      title="Vitrinada ko'rish"
                      className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Rasm</th>
                  <th className="px-5 py-4">Nomi</th>
                  <th className="px-5 py-4">Kategoriya</th>
                  <th className="px-5 py-4">Sotuv Narxi</th>
                  <th className="px-5 py-4">Targetolog Ulushi</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((prod) => {
                  const img = getProductImageUrl(prod.image);
                  const isCreating = creatingProductId === prod.id;
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{prod.id}</td>
                      <td className="px-5 py-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                          {img ? (
                            <img
                              src={img}
                              alt={prod.name_uz}
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <Package className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{prod.name_uz}</p>
                        {prod.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">
                            {prod.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">
                          {prod.category?.name_uz || 'Umumiy'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-black text-slate-900 text-sm">
                        ${Number(prod.price).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 font-extrabold text-emerald-600 text-sm">
                        ${Number(prod.edvirtiser_share || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        {prod.is_active ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Sotuvda</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                            <XCircle className="w-3 h-3 text-slate-400" />
                            <span>Nofaol</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <button
                            type="button"
                            disabled={isCreating}
                            onClick={() => handleQuickCreateStream(prod)}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-slate-900 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                          >
                            {isCreating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Share2 className="w-3.5 h-3.5" />
                            )}
                            <span>Oqim yaratish</span>
                          </button>

                          {onSelectProduct && (
                            <button
                              type="button"
                              onClick={() => onSelectProduct(prod.id)}
                              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold rounded-xl text-xs transition cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Ko&apos;rish</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
