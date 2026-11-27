import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ordersService } from '../../services/ordersService';
import OrderReceiptModal, { formatOrderApiError } from '../crm/OrderReceiptModal';
import {
  X,
  CheckCircle2,
  ShoppingBag,
  User,
  Phone,
  DollarSign,
  AlertCircle,
  Loader2,
  Package,
  MapPin,
  MessageSquare,
  Printer,
  QrCode,
} from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function OrderModal({ product, onClose, onSuccess }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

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
  const rawQrCode = successData?.qr_code ? String(successData.qr_code).trim() : '';
  const qrValueForSvg = rawQrCode || `LIDER-${successOrderId || 'NEW'}`;

  return (
    <>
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
                  Buyurtma Qabul Qilindi!
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Buyurtma raqami:{' '}
                  <span className="font-extrabold text-emerald-600">#{successOrderId}</span>
                </p>
              </div>

              {/* QR Code & Print Block */}
              <div className="p-4 bg-slate-950 text-white rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                <div className="flex items-center space-x-3.5">
                  <div className="p-2 bg-white rounded-xl shrink-0">
                    <QRCodeSVG
                      value={qrValueForSvg}
                      size={68}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <div>
                    <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                      <QrCode className="w-3 h-3" />
                      <span>Post Control QR</span>
                    </span>
                    <p className="font-mono text-sm font-black text-white tracking-wider mt-0.5">
                      {rawQrCode || qrValueForSvg}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowReceiptModal(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition cursor-pointer shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Chek / QR chop etish</span>
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mijoz:</span>
                  <span className="font-bold text-slate-900">{successData.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Telefon:</span>
                  <span className="font-bold text-slate-900">{successData.customer_phone}</span>
                </div>
                {successData.address && (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">Manzil:</span>
                    <span className="font-bold text-slate-900 text-right">
                      {successData.address}
                    </span>
                  </div>
                )}
                {successData.comment && (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">Izoh:</span>
                    <span className="font-bold text-slate-800 text-right">
                      {successData.comment}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Summa:</span>
                  <span className="font-extrabold text-emerald-600">
                    ${Number(successData.price).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Holati:</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-bold uppercase text-[10px]">
                    {successData.status}
                  </span>
                </div>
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
                    ${Number(product.price).toLocaleString()}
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
                <label className="text-xs font-bold text-slate-700">Mijoz Ismi *</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ism Familiya"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10"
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
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Manzil (Address)</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Viloyat, tuman, ko'cha va uy raqami..."
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Izoh (Comment)</label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Qo'shimcha izoh yoki mo'ljal..."
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10 resize-y"
                  />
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
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-extrabold text-slate-700 cursor-not-allowed select-none"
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
                    <span>Tasdiqlash</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showReceiptModal && successData && (
        <OrderReceiptModal
          order={successData}
          onClose={() => setShowReceiptModal(false)}
          autoPrint={true}
        />
      )}
    </>
  );
}
