import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { productsService } from '../../services/productsService';
import { ordersService } from '../../services/ordersService';
import OrderReceiptModal, { formatOrderApiError } from '../crm/OrderReceiptModal';
import { getProductImageUrl } from '../../utils/imageUrl';
import {
  ArrowLeft,
  Package,
  CheckCircle,
  Truck,
  ShieldCheck,
  Clock,
  Phone,
  User,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  ShoppingBag,
  MapPin,
  MessageSquare,
  Printer,
  QrCode,
} from 'lucide-react';

export default function ProductDetailPage({ productId, onBack, onOrderSuccess, onSelectProduct }) {
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Order form states
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    const fetchProductData = async () => {
      setLoading(true);
      setError(null);
      setOrderSuccess(null);
      setOrderError('');
      try {
        const prod = await productsService.getProductById(productId);
        setProduct(prod);

        const allProds = await productsService.getProducts();
        if (Array.isArray(allProds)) {
          const related = allProds
            .filter((p) => p.id !== prod.id && p.category?.name_uz === prod.category?.name_uz)
            .slice(0, 4);
          setRelatedProducts(related);
        }
      } catch (err) {
        console.error(err);
        setError("Mahsulot ma'lumotlarini yuklashda xatolik yuz berdi.");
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

    if (!customerName.trim() || !customerPhone.trim()) {
      setOrderError("Mijoz ismi va telefon raqamini to'liq kiriting");
      return;
    }

    setOrderLoading(true);
    try {
      const urlStream =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('stream') ||
            sessionStorage.getItem('active_stream_id')
          : null;

      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        product: product.id,
        product_name: product.name_uz,
        price: parseFloat(product.price),
        edvirtiser_share: parseFloat(product.edvirtiser_share) || 0,
        status: 'new',
        address: address.trim(),
        comment: comment.trim(),
        ...(urlStream && !Number.isNaN(Number(urlStream)) ? { stream: Number(urlStream) } : {}),
      };

      const result = await ordersService.createOrder(payload);
      const mergedResult = {
        ...payload,
        ...result,
        address: result?.address ?? address.trim(),
        comment: result?.comment ?? comment.trim(),
      };
      setOrderSuccess(mergedResult);
      if (onOrderSuccess) onOrderSuccess(mergedResult);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setOrderError('Avtorizatsiya muddati tugagan. Iltimos, qayta tizimga kiring.');
      } else {
        setOrderError(formatOrderApiError(err, 'Buyurtma yaratishda xatolik yuz berdi'));
      }
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">Mahsulot sahifasi yuklanmoqda...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900">Mahsulot topilmadi</h3>
        <p className="text-sm text-slate-500">{error || 'Qidirilayotgan mahsulot mavjud emas.'}</p>
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition cursor-pointer"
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
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-white hover:bg-slate-900 text-slate-700 hover:text-white font-bold text-xs rounded-2xl border border-slate-200/90 shadow-2xs transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Katalogga qaytish</span>
        </button>

        <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
          <span className="cursor-pointer hover:text-emerald-600" onClick={onBack}>
            Vitrina
          </span>
          <span>/</span>
          <span className="text-slate-700">{product.category?.name_uz || 'Kategoriya'}</span>
          <span>/</span>
          <span className="text-emerald-600 font-bold truncate max-w-xs">{product.name_uz}</span>
        </div>
      </div>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/90 shadow-xs">
        {/* Left: Product Image & Highlights (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="relative aspect-square w-full rounded-3xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-center p-8 overflow-hidden group">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name_uz}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-white shadow-sm border border-slate-200 flex items-center justify-center text-emerald-600">
                <Package className="w-12 h-12" />
              </div>
            )}

            <div className="absolute top-4 left-4">
              <span className="px-3.5 py-1.5 text-xs font-bold rounded-full bg-slate-900/85 backdrop-blur-md text-white shadow-xs">
                {product.category?.name_uz || 'Kategoriya'}
              </span>
            </div>

            {product.is_active && (
              <div className="absolute top-4 right-4 flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 text-xs font-bold">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Omborda mavjud</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60 text-center space-y-1">
              <Truck className="w-5 h-5 text-emerald-600 mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">Tezkor yetkazish</p>
              <p className="text-[10px] text-slate-400">12 viloyat bo'ylab</p>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60 text-center space-y-1">
              <ShieldCheck className="w-5 h-5 text-amber-500 mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">Asl sifat</p>
              <p className="text-[10px] text-slate-400">100% kafolat</p>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60 text-center space-y-1">
              <Clock className="w-5 h-5 text-teal-600 mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">Avto-CRM</p>
              <p className="text-[10px] text-slate-400">24/7 qabul</p>
            </div>
          </div>
        </div>

        {/* Right: Info & Direct Order Box (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                ARTIKUL #{product.id}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 font-medium">
                Bo'lim: <strong className="text-slate-800">{product.category?.name_uz || 'Umumiy'}</strong>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight m-0">
              {product.name_uz}
            </h1>

            {/* Dark Price Banner */}
            <div className="p-5 rounded-2xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-4 border border-slate-800">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                  Mahsulot narxi
                </span>
                <span className="text-3xl font-black text-white">
                  ${Number(product.price).toLocaleString()}
                </span>
              </div>
            </div>

            {product.description && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center space-x-2 text-slate-800 font-bold text-xs uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mahsulot haqida</span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-slate-700 text-sm leading-relaxed whitespace-pre-line">
                  {product.description}
                </div>
              </div>
            )}
          </div>

          {/* Direct Order Form */}
          <div className="border border-slate-200/90 rounded-3xl p-6 bg-[#f8fafc] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Yangi buyurtma rasmiylashtirish</h3>
                  <p className="text-xs text-slate-500">Ma'lumotlar to'g'ridan-to'g'ri CRM bazasiga tushadi</p>
                </div>
              </div>
            </div>

            {orderSuccess ? (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-4">
                <div className="flex items-center space-x-2 text-emerald-900 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Buyurtma muvaffaqiyatli qabul qilindi!</span>
                </div>

                {/* Post Control QR & Print Receipt */}
                <div className="p-3.5 bg-slate-950 text-white rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-white rounded-xl shrink-0">
                      <QRCodeSVG
                        value={String(
                          orderSuccess.qr_code || `LIDER-${orderSuccess.pk || orderSuccess.id}`
                        )}
                        size={60}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                    <div>
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                        <QrCode className="w-3 h-3" />
                        <span>Post Control QR Kod</span>
                      </span>
                      <p className="font-mono text-sm font-black text-white mt-0.5">
                        {orderSuccess.qr_code || `LIDER-${orderSuccess.pk || orderSuccess.id}`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowReceiptModal(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Chek / QR chop etish</span>
                  </button>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    Buyurtma ID:{' '}
                    <strong className="text-slate-900">
                      #{orderSuccess.pk || orderSuccess.id}
                    </strong>
                  </p>
                  <p>
                    Mijoz:{' '}
                    <strong className="text-slate-900">{orderSuccess.customer_name}</strong> (
                    {orderSuccess.customer_phone})
                  </p>
                  {orderSuccess.address && (
                    <p>
                      Manzil: <strong className="text-slate-900">{orderSuccess.address}</strong>
                    </p>
                  )}
                  {orderSuccess.comment && (
                    <p>
                      Izoh: <strong className="text-slate-800">{orderSuccess.comment}</strong>
                    </p>
                  )}
                  <p>
                    Summa:{' '}
                    <strong className="text-emerald-700">
                      ${Number(orderSuccess.price).toLocaleString()}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderSuccess(null)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Yana buyurtma kiritish
                </button>
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="space-y-4">
                {orderError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center space-x-2 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{orderError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Mijoz Ismi *</label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ism va familiya"
                        className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Telefon Raqami *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+998901234567"
                        className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Manzil (Address)</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Viloyat, tuman, ko'cha va uy..."
                        className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Izoh (Comment)</label>
                    <div className="relative">
                      <MessageSquare className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Qo'shimcha izoh yoki mo'ljal..."
                        className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Narx ($)</label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={Number(product.price).toLocaleString()}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 cursor-not-allowed select-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={orderLoading}
                  className="w-full py-3.5 px-6 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {orderLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Yuborilmoqda...</span>
                    </>
                  ) : (
                    <span>Buyurtmani Tasdiqlash</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {showReceiptModal && orderSuccess && (
        <OrderReceiptModal
          order={orderSuccess}
          onClose={() => setShowReceiptModal(false)}
          autoPrint={true}
        />
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-4 pt-4">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">O'xshash Mahsulotlar</h3>
            <p className="text-xs text-slate-500">"{product.category?.name_uz}" bo'limidagi boshqa takliflar</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((rel) => {
              const relImg = getProductImageUrl(rel.image);
              return (
                <div
                  key={rel.id}
                  onClick={() => onSelectProduct(rel.id)}
                  className="bg-white p-4 rounded-3xl border border-slate-200/80 hover:border-emerald-500/50 hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="h-40 bg-[#f8fafc] rounded-2xl flex items-center justify-center overflow-hidden p-3 mb-3 border border-slate-100">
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
                    <p className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-emerald-600 transition-colors">
                      {rel.name_uz}
                    </p>
                    <p className="text-base font-black text-slate-900">
                      ${Number(rel.price).toLocaleString()}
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
