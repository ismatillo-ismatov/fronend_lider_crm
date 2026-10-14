import React, { useState, useEffect } from 'react';
import { productsService } from '../../services/productsService';
import { ordersService } from '../../services/ordersService';
import { useAuth } from '../../context/AuthContext';
import { getProductImageUrl } from '../../utils/imageUrl';
import {
  ArrowLeft,
  Package,
  TrendingUp,
  CheckCircle,
  Truck,
  ShieldCheck,
  Clock,
  Phone,
  User,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  LogIn,
  Loader2,
  Share2,
  FileText,
} from 'lucide-react';

export default function ProductDetailPage({ productId, onBack, onOrderSuccess, onSelectProduct }) {
  const { isAuthenticated, setIsLoginModalOpen } = useAuth();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Order form states
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998');
  const [orderPrice, setOrderPrice] = useState('');
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  useEffect(() => {
    const fetchProductData = async () => {
      setLoading(true);
      setError(null);
      setOrderSuccess(null);
      setOrderError('');
      try {
        const prod = await productsService.getProductById(productId);
        setProduct(prod);
        setOrderPrice(prod?.price || '');

        // Fetch related products for recommendations
        const allProds = await productsService.getProducts();
        if (Array.isArray(allProds)) {
          const related = allProds
            .filter((p) => p.id !== prod.id && p.category?.name_uz === prod.category?.name_uz)
            .slice(0, 4);
          setRelatedProducts(related);
        }
      } catch (err) {
        console.error(err);
        setError('Mahsulot ma\'lumotlarini yuklashda xatolik yuz berdi.');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchProductData();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [productId]);

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    setOrderError('');

    if (!isAuthenticated) {
      setOrderError('Buyurtma saqlash uchun tizimga operator/xodim sifatida kirish talab qilinadi.');
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setOrderError('Mijoz ismi va telefon raqamini to\'liq kiriting');
      return;
    }

    setOrderLoading(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        product: product.id,
        price: parseFloat(orderPrice) || parseFloat(product.price),
        status: 'new',
      };

      const result = await ordersService.createOrder(payload);
      setOrderSuccess(result);
      if (onOrderSuccess) onOrderSuccess(result);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setOrderError('Avtorizatsiya muddati tugagan. Iltimos, qayta tizimga kiring.');
      } else {
        setOrderError(
          err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          'Buyurtma yaratishda xatolik yuz berdi'
        );
      }
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500">Mahsulot sahifasi yuklanmoqda...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Mahsulot topilmadi</h3>
        <p className="text-sm text-slate-500">{error || 'Qidirilayotgan mahsulot mavjud emas.'}</p>
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Katalogga qaytish</span>
        </button>
      </div>
    );
  }

  const imageUrl = getProductImageUrl(product.image);

  return (
    <div className="space-y-10 pb-20 animate-in fade-in duration-300">
      {/* Navigation Breadcrumbs & Back Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs rounded-xl border border-slate-200 shadow-2xs transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Vitrinaga qaytish</span>
        </button>

        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <span className="cursor-pointer hover:text-blue-600" onClick={onBack}>
            Vitrina
          </span>
          <span>/</span>
          <span className="text-slate-700 font-medium">{product.category?.name_uz || 'Kategoriya'}</span>
          <span>/</span>
          <span className="text-blue-600 font-semibold truncate max-w-xs">{product.name_uz}</span>
        </div>
      </div>

      {/* Main Product Card Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm">
        {/* Left Column: Image & Badges (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative aspect-square w-full rounded-2xl bg-gradient-to-tr from-slate-50 to-slate-100 border border-slate-200/80 flex items-center justify-center p-6 overflow-hidden group">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name_uz}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-white shadow-md flex items-center justify-center text-blue-600">
                <Package className="w-14 h-14" />
              </div>
            )}

            {/* Badges on image */}
            <div className="absolute top-4 left-4">
              <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-white/95 backdrop-blur-md text-slate-700 shadow-xs border border-slate-200">
                {product.category?.name_uz || 'Kategoriya'}
              </span>
            </div>

            {product.is_active && (
              <div className="absolute top-4 right-4 flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-semibold shadow-xs">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Sotuvda mavjud</span>
              </div>
            )}
          </div>

          {/* Value Props Pills */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center space-y-1">
              <Truck className="w-5 h-5 text-blue-600 mx-auto" />
              <p className="text-[11px] font-semibold text-slate-800">Tezkor yetkazish</p>
              <p className="text-[10px] text-slate-400">barcha viloyatlarga</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center space-y-1">
              <ShieldCheck className="w-5 h-5 text-emerald-600 mx-auto" />
              <p className="text-[11px] font-semibold text-slate-800">Kafolatlangan</p>
              <p className="text-[10px] text-slate-400">100% sifat nazorati</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center space-y-1">
              <Clock className="w-5 h-5 text-purple-600 mx-auto" />
              <p className="text-[11px] font-semibold text-slate-800">24/7 Qabul</p>
              <p className="text-[10px] text-slate-400">avtomatik CRM</p>
            </div>
          </div>
        </div>

        {/* Right Column: Details & Fast Order Form (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                ID: #{product.id}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500">
                Kategoriya: <strong className="text-slate-700">{product.category?.name_uz || 'Umumiy'}</strong>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight m-0">
              {product.name_uz}
            </h1>

            {/* Price section */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/60 to-indigo-50/40 border border-blue-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider block">
                  Asosiy narxi:
                </span>
                <span className="text-3xl font-black text-slate-900">
                  {Number(product.price).toLocaleString()} $
                </span>
              </div>

              {Number(product.edvirtiser_share) > 0 && (
                <div className="bg-white/80 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-amber-200 shadow-2xs">
                  <div className="flex items-center space-x-1.5 text-xs text-amber-800 font-medium">
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                    <span>Reklamachi ulushi:</span>
                    <strong className="text-amber-900 font-bold">
                      {Number(product.edvirtiser_share).toLocaleString()} $
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* Description section */}
            {product.description && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center space-x-2 text-slate-800 font-semibold text-xs uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Mahsulot Tavsifi</span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl text-slate-700 text-sm leading-relaxed whitespace-pre-line shadow-2xs">
                  {product.description}
                </div>
              </div>
            )}
          </div>

          {/* Quick Order Box directly inside Detail Page */}
          <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Ushbu mahsulotga buyurtma berish</h3>
                <p className="text-xs text-slate-500">Mijoz ma'lumotlarini kiriting va buyurtmani tasdiqlang</p>
              </div>
            </div>

            {orderSuccess ? (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Buyurtma muvaffaqiyatli qabul qilindi!</span>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>Buyurtma raqami: <strong className="text-slate-900">#{orderSuccess.pk || orderSuccess.id}</strong></p>
                  <p>Mijoz: <strong className="text-slate-900">{orderSuccess.customer_name}</strong> ({orderSuccess.customer_phone})</p>
                  <p>Summa: <strong className="text-emerald-700">{Number(orderSuccess.price).toLocaleString()} $</strong></p>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderSuccess(null)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
                >
                  Yana buyurtma berish
                </button>
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="space-y-4">
                {!isAuthenticated && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-start space-x-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                    <div className="space-y-1.5 flex-1">
                      <p>
                        Buyurtma yaratish uchun tizimda operator / xodim sifatida kirgan bo'lishingiz lozim.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsLoginModalOpen(true)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium text-xs transition cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>CRM hisobiga kirish</span>
                      </button>
                    </div>
                  </div>
                )}

                {orderError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{orderError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Customer name */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Mijoz Ismi *</label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Mijoz to'liq ismi"
                        className="w-full pl-10 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  {/* Customer phone */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Telefon Raqami *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+998901234567"
                        className="w-full pl-10 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Price input */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Kelishilgan Narx ($) *</label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={orderPrice}
                      onChange={(e) => setOrderPrice(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={orderLoading}
                  className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {orderLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Buyurtma rasmiylashtirilmoqda...</span>
                    </>
                  ) : (
                    <span>Buyurtmani Rasmiylashtirish (POST /api/orders/orders/)</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <div className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900">O'xshash Mahsulotlar</h3>
              <p className="text-xs text-slate-500">"{product.category?.name_uz}" kategoriyasidagi boshqa tovarlar</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((rel) => {
              const relImg = getProductImageUrl(rel.image);
              return (
                <div
                  key={rel.id}
                  onClick={() => onSelectProduct(rel.id)}
                  className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="h-36 bg-slate-50 rounded-xl flex items-center justify-center overflow-hidden p-2 mb-3">
                    {relImg ? (
                      <img
                        src={relImg}
                        alt={rel.name_uz}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-slate-400" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors">
                      {rel.name_uz}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {Number(rel.price).toLocaleString()} $
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
