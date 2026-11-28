import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ordersService } from '../../services/ordersService';
import { STATUS_OPTIONS } from '../../utils/orderStatusConfig';
import OrderReceiptModal, {
  formatOrderApiError,
  getOrderFullAddress,
} from './OrderReceiptModal';
import {
  X,
  AlertCircle,
  Loader2,
  Printer,
  QrCode,
  MapPin,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';

const normalizeStatus = (st) => {
  const s = String(st || '').trim().toLowerCase();
  if (s === 'callback') return 'calback';
  return s;
};

export default function OrderStatusModal({ order, onClose, onUpdated }) {
  const currentNormalized = normalizeStatus(order?.status) || 'new';
  const [status, setStatus] = useState(currentNormalized);
  const [address, setAddress] = useState(order?.address || '');
  const [comment, setComment] = useState(order?.comment || '');
  const [courierId, setCourierId] = useState(
    order?.courier && typeof order.courier === 'object'
      ? order.courier.id ?? order.courier.pk ?? ''
      : order?.courier || ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  if (!order) return null;

  const orderId = order.pk || order.id;
  const rawQrCode = order.qr_code ? String(order.qr_code).trim() : '';
  const qrValueForSvg = rawQrCode || `LIDER-${orderId}`;

  const liveOrderForPrint = {
    ...order,
    status,
    address: address.trim(),
    comment: comment.trim(),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        status,
        address: address.trim(),
        comment: comment.trim(),
      };
      if (courierId !== '' && courierId !== null && courierId !== undefined) {
        payload.courier = Number(courierId);
      }

      const updated = await ordersService.updateOrder(orderId, payload);
      if (onUpdated) await onUpdated(updated);
      onClose();
    } catch (err) {
      console.error(err);
      setError(formatOrderApiError(err, 'Buyurtmani yangilashda xatolik yuz berdi'));
    } finally {
      setLoading(false);
    }
  };

  const regionDistrictInfo = getOrderFullAddress({
    region: order.region,
    district: order.district,
    address: '',
  });

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
        <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base leading-tight">
                  Buyurtma #{orderId} Tafsilotlari va Tahrirlash
                </h3>
                {rawQrCode && (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold">
                    {rawQrCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {order.customer_name} • {order.customer_phone} •{' '}
                {Number(order.price || 0).toLocaleString()} so&apos;m
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-5 max-h-[84vh] overflow-y-auto"
          >
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* 1. Post Control QR Code & Print Receipt Card */}
            <div className="p-4 bg-slate-950 text-white rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div
                  className="bg-white p-3 rounded-lg inline-block shrink-0 shadow-md"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <QRCodeSVG
                    value={qrValueForSvg}
                    size={76}
                    level="M"
                    includeMargin={false}
                    bgColor="#ffffff"
                    fgColor="#000000"
                  />
                </div>
                <div className="space-y-1">
                  <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Post Control QR Kod</span>
                  </span>
                  <p className="font-mono text-base font-black text-white tracking-wider">
                    {rawQrCode || 'QR kod mavjud emas'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {order.product_name || `Tovar #${order.product || '—'}`} •{' '}
                    {Number(order.price || 0).toLocaleString()} so&apos;m
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowReceiptModal(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-emerald-600/25 transition cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Chek / QR chop etish</span>
              </button>
            </div>

            {/* 2. Address (Manzil) and Comment (Izoh) Editable Fields */}
            <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>Yetkazib berish manzili va izoh</span>
                </span>
                {regionDistrictInfo && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                    {regionDistrictInfo}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Manzil (Address)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Viloyat, tuman, mahalla, ko'cha va uy raqami..."
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Izoh (Comment)
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Operator yoki admin izohi, mo'ljal, yetkazish vaqti..."
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/10 resize-y"
                  />
                </div>
              </div>
            </div>

            {/* 3. Current & New Status Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Buyurtma Holati (11 ta status)
                </label>
                <span className="px-2.5 py-0.5 rounded-lg font-extrabold uppercase bg-slate-900 text-white text-[10px]">
                  Joriy: {order.status}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const isSelected = normalizeStatus(status) === normalizeStatus(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`p-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer flex items-center justify-between text-left ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/70 text-slate-900 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      <span className="truncate pr-1">{opt.label}</span>
                      {isSelected ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-md uppercase font-extrabold border shrink-0 ${opt.color}`}
                        >
                          {opt.value}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Courier ID */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Kuryer ID (Ixtiyoriy)
              </label>
              <input
                type="number"
                value={courierId}
                onChange={(e) => setCourierId(e.target.value)}
                placeholder="Masalan: 3"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
              />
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
                    <span>Saqlanmoqda...</span>
                  </>
                ) : (
                  <span>Saqlash</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showReceiptModal && (
        <OrderReceiptModal
          order={liveOrderForPrint}
          onClose={() => setShowReceiptModal(false)}
          autoPrint={true}
        />
      )}
    </>
  );
}
