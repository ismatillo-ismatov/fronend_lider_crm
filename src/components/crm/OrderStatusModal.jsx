import React, { useState } from 'react';
import { ordersService } from '../../services/ordersService';
import { X, CheckCircle, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'new', label: 'Yangi', color: 'bg-blue-100 text-blue-700' },
  { value: 'ready', label: 'Tayyor', color: 'bg-amber-100 text-amber-700' },
  { value: 'delivering', label: 'Yetkazilmoqda', color: 'bg-purple-100 text-purple-700' },
  { value: 'hold', label: 'Hold', color: 'bg-orange-100 text-orange-700' },
  { value: 'archived', label: 'Arxiv', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'returned', label: 'Qaytarilgan', color: 'bg-red-100 text-red-700' },
];

export default function OrderStatusModal({ order, onClose, onUpdated }) {
  const [status, setStatus] = useState(order?.status || 'new');
  const [courierId, setCourierId] = useState(order?.courier || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        status,
      };

      if (courierId) {
        payload.courier = Number(courierId);
      }

      await ordersService.updateOrder(order.pk || order.id, payload);
      if (onUpdated) onUpdated();
      onClose();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data) ||
        'Holatni yangilashda xatolik yuz berdi'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div>
            <h3 className="font-semibold text-base leading-tight">
              Buyurtma #{order.pk || order.id} Holatini O'zgartirish
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{order.customer_name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Current vs New preview */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Hozirgi holat:</span>
            <span className="px-2.5 py-1 rounded-md font-semibold uppercase bg-slate-200 text-slate-800 text-[10px]">
              {order.status}
            </span>
          </div>

          {/* Select Status */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Yangi Holat (Status)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`p-2.5 rounded-xl border text-xs font-medium transition cursor-pointer flex items-center justify-between ${
                    status === opt.value
                      ? 'border-blue-600 bg-blue-50/50 text-blue-900 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md uppercase font-bold ${opt.color}`}>
                    {opt.value}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Courier Assignment */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Kuryer ID (Ixtiyoriy)
            </label>
            <input
              type="number"
              value={courierId}
              onChange={(e) => setCourierId(e.target.value)}
              placeholder="Masalan: 3 (Kuryer ID raqami)"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
            <p className="text-[11px] text-slate-400">
              Buyurtmani ma'lum bir kuryerga biriktirish uchun uning ID raqamini kiriting.
            </p>
          </div>

          {/* Buttons */}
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
                  <span>Saqlanmoqda...</span>
                </>
              ) : (
                <span>Saqlash (PATCH)</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
