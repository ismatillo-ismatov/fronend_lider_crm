import React, { useState } from 'react';
import { ordersService } from '../../services/ordersService';
import { formatOrderApiError } from '../crm/OrderReceiptModal';
import {
  X,
  CheckCircle2,
  ShoppingBag,
  User,
  Phone,
  AlertCircle,
  Loader2,
  Package,
} from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function OrderModal({ product, onClose, onSuccess }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  if (!product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Mijoz ismi va telefon raqamini to'ldiring");
      return;
    }

    setLoading(true);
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
        address: '',
        comment: '',
        ...(urlStream && !Number.isNaN(Number(urlStream)) ? { stream: Number(urlStream) } : {}),
      };

      const result = await ordersService.createOrder(payload);
      const mergedResult = {
        ...payload,
        ...result,
      };
      setSuccessData(mergedResult);
      if (onSuccess) onSuccess(mergedResult);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setError('Avtorizatsiya muddati tugagan. Iltimos qayta kiring.');
      } else {
        setError(formatOrderApiError(err, 'Buyurtma yaratishda xatolik yuz berdi'));
      }
    } finally {
      setLoading(false);
    }
  };

  const successOrderId = successData?.pk || successData?.id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-600/30">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">Tezkor Buyurtma</h3>
              <p className="text-xs text-slate-400">
                Artikul #{product.id} • {product.name_uz}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {successData ? (
          <div className="p-6 sm:p-8 text-center space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-xl font-extrabold text-slate-900">
                Buyurtma muvaffaqiyatli qabul qilindi!
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Buyurtma raqami:{' '}
                <span className="font-extrabold text-emerald-600">#{successOrderId}</span>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Buyurtma raqami:</span>
                <span className="font-bold text-slate-900">#{successOrderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mijoz:</span>
                <span className="font-bold text-slate-900">{successData.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Telefon:</span>
                <span className="font-bold text-slate-900">{successData.customer_phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Summa:</span>
                <span className="font-extrabold text-emerald-600">
                  {Number(successData.price).toLocaleString()} so&apos;m
                </span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800">
              Tez orada operatorlarimiz siz bilan bog&apos;lanadi
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs rounded-2xl transition cursor-pointer"
            >
              Yopish
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 max-h-[82vh] overflow-y-auto"
          >
            {/* Product summary card */}
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-13 h-13 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {getProductImageUrl(product.image) ? (
                    <img
                      src={getProductImageUrl(product.image)}
                      alt={product.name_uz}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-emerald-600" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 line-clamp-1">
                    {product.name_uz}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {product.category?.name_uz || 'Umumiy'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Narxi
                </span>
                <p className="text-base font-black text-emerald-600">
                  {Number(product.price).toLocaleString()} so&apos;m
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center space-x-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Mijoz ismi *</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ism va familiya"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Telefon raqami *</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998901234567"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-2xl transition cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-bold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <span>Buyurtmani Tasdiqlash</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
