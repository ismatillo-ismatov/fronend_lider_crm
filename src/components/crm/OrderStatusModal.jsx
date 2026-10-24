import React, { useState } from 'react';
import { ordersService } from '../../services/ordersService';
import { X, AlertCircle, Loader2 } from 'lucide-react';

export const STATUS_OPTIONS = [
  { value: 'new', label: 'Yangi buyurtmalar', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'accepted', label: 'Qabul qilingan', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'ready', label: 'Dostafkaga tayyor', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'delivering', label: 'Yetkazilmoqda', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'delivered', label: 'Yetkazib berilgan', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { value: 'later', label: 'Keyin oladi', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'hold', label: 'Hold', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'callback', label: 'Qayta aloqa', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { value: 'archived', label: 'Arxiv', color: 'bg-slate-900 text-white border-slate-900' },
  { value: 'returned', label: 'Qaytib kelgan', color: 'bg-red-50 text-red-700 border-red-200' },
  { value: 'canceled', label: 'Bekor qilingan', color: 'bg-rose-50 text-rose-700 border-rose-200' },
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
      const payload = { status };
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
          <div>
            <h3 className="font-extrabold text-base leading-tight">
              Buyurtma #{order.pk || order.id} Holati
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{order.customer_name} • {order.customer_phone}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
            <span className="text-slate-500 font-semibold">Joriy status:</span>
            <span className="px-2.5 py-1 rounded-lg font-extrabold uppercase bg-slate-900 text-white text-[10px]">
              {order.status}
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Yangi Holatni Tanlang (11 ta status)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`p-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer flex items-center justify-between text-left ${
                    status === opt.value
                      ? 'border-emerald-600 bg-emerald-50/60 text-slate-900 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                  }`}
                >
                  <span className="truncate pr-1">{opt.label}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md uppercase font-extrabold border shrink-0 ${opt.color}`}>
                    {opt.value}
                  </span>
                </button>
              ))}
            </div>
          </div>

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
                <span>Yangilash</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
