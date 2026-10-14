import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ordersService } from '../../services/ordersService';
import { X, CheckCircle2, ShoppingCart, User, Phone, DollarSign, AlertCircle, LogIn, Loader2, Package } from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function OrderModal({ product, onClose, onSuccess }) {
  const { isAuthenticated, setIsLoginModalOpen } = useAuth();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998');
  const [price, setPrice] = useState(product?.price || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  if (!product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isAuthenticated) {
      setError('Buyurtma yaratish uchun tizimga kirishingiz (JWT Token) talab qilinadi.');
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Mijoz ismi va telefon raqamini to\'ldiring');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        product: product.id,
        price: parseFloat(price) || parseFloat(product.price),
        status: 'new',
      };

      const result = await ordersService.createOrder(payload);
      setSuccessData(result);
      if (onSuccess) onSuccess(result);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setError('Avtorizatsiya muddati tugagan. Iltimos qayta kiring.');
      } else {
        setError(
          err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          'Buyurtma yaratishda xatolik yuz berdi'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-600 rounded-xl">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-base leading-tight">Tezkor Buyurtma Berish</h3>
              <p className="text-xs text-slate-400">ID: #{product.id} • {product.name_uz}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {successData ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-900">Buyurtma Muvaffaqiyatli Qabul Qilindi!</h4>
              <p className="text-sm text-slate-600 mt-1">
                Buyurtma raqami: <span className="font-semibold text-blue-600">#{successData.pk || successData.id}</span>
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs space-y-1.5 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Mijoz:</span>
                <span className="font-medium">{successData.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Telefon:</span>
                <span className="font-medium">{successData.customer_phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Summa:</span>
                <span className="font-medium text-emerald-600">{Number(successData.price).toLocaleString()} $</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 font-semibold uppercase text-[10px]">
                  {successData.status}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition cursor-pointer"
            >
              Yopish
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Product summary card */}
            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-lg bg-white border border-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                  {getProductImageUrl(product.image) ? (
                    <img
                      src={getProductImageUrl(product.image)}
                      alt={product.name_uz}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-blue-500" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-blue-900 line-clamp-1">{product.name_uz}</p>
                  <p className="text-[11px] text-blue-700">
                    Kategoriya: {product.category?.name_uz || 'Umumiy'}
                  </p>
                  {product.description && (
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {product.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] text-blue-600 font-bold block">Narxi:</span>
                <p className="text-sm font-extrabold text-blue-900">{Number(product.price).toLocaleString()} $</p>
              </div>
            </div>

            {/* Auth notice if user is not logged in */}
            {!isAuthenticated && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <p>
                    Backend tizimi xavfsizlik talablariga ko'ra yangi buyurtma kiritish uchun Operator / Xodim hisobiga kirish lozim.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium text-xs transition cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>CRM ga kirish</span>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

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
                  placeholder="Ism Familiya"
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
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
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* Price */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Kelishilgan Narx ($) *</label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2 flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-sm rounded-xl transition cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium text-sm rounded-xl shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <span>Buyurtma Berish</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
