import React, { useState, useEffect } from 'react';
import { paymentsService } from '../../../services/paymentsService';
import { formatCardNumber } from '../../../utils/orderStatusConfig';
import {
  Banknote,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
  AlertCircle,
  User,
  CreditCard,
  MessageSquare,
} from 'lucide-react';

const STATUS_BADGE = {
  pending: {
    label: 'Kutilmoqda',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  paid: {
    label: "To'langan",
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rad etilgan',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

export default function AdminPaymentRequestsSection({ defaultRole = '' }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState(defaultRole);
  const [processingId, setProcessingId] = useState(null);
  const [commentMap, setCommentMap] = useState({});

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await paymentsService.getPaymentRequests({
        status: statusFilter,
        role: roleFilter || undefined,
      });
      setRequests(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404) {
        setError(
          "Backendda /api/users/payments/ endpointi topilmadi (404). Backend config/urls.py fayliga users.urls ulanganini tekshiring."
        );
      } else {
        setError("To'lov so'rovlarini yuklashda xatolik yuz berdi.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter, roleFilter]);

  const handleAction = async (reqId, newStatus) => {
    setProcessingId(reqId);
    try {
      const admin_comment = commentMap[reqId] || (newStatus === 'paid' ? "To'lab berildi" : 'Rad etildi');
      await paymentsService.updatePaymentRequest(reqId, {
        status: newStatus,
        admin_comment,
      });
      fetchRequests();
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          "So'rov holatini o'zgartirishda xatolik yuz berdi"
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Filters */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Pul Yechish So'rovlari Boshqaruvi (Superadmin)
            </h2>
            <p className="text-xs text-slate-500">
              Reklamachi va xodimlarning karta orqali pul yechish so'rovlarini tasdiqlash yoki rad etish
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
          >
            <option value="">Barcha rollar</option>
            <option value="affiliate">Reklamachi (affiliate)</option>
            <option value="operator">Operator</option>
            <option value="courier">Kuryer</option>
          </select>

          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'pending', label: 'Kutilmoqda' },
              { id: 'paid', label: "To'langan" },
              { id: 'rejected', label: 'Rad etilgan' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === t.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchRequests}
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">To'lov so'rovlari yuklanmoqda...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-2 m-4">
            <AlertCircle className="w-7 h-7 text-red-600 mx-auto" />
            <p className="text-xs font-bold text-red-800">{error}</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs font-medium">
            Tanlangan filtr bo'yicha to'lov so'rovlari topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Foydalanuvchi</th>
                  <th className="px-5 py-4">Karta Ma'lumotlari</th>
                  <th className="px-5 py-4">Summa</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4">Admin Izohi</th>
                  <th className="px-5 py-4 text-right">Tasdiqlash / Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => {
                  const st = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
                  const Icon = st.icon;
                  const isPending = req.status === 'pending';

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{req.id}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {req.username || req.user_username || `User #${req.user}`}
                            </p>
                            {req.created_at && (
                              <p className="text-[10px] text-slate-400">
                                {new Date(req.created_at).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <p className="font-mono font-bold text-slate-900">
                              {formatCardNumber(req.card_number)}
                            </p>
                            {req.card_holder && (
                              <p className="text-[10px] text-slate-500 font-semibold uppercase">
                                {req.card_holder}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-black text-slate-900 text-sm">
                        ${Number(req.amount).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${st.cls}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {isPending ? (
                          <div className="relative w-44">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                            <input
                              type="text"
                              value={commentMap[req.id] ?? ''}
                              onChange={(e) =>
                                setCommentMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="Izoh yozish..."
                              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-emerald-500"
                            />
                          </div>
                        ) : (
                          <span className="text-slate-600 font-medium">
                            {req.admin_comment || '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="inline-flex items-center space-x-2">
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              onClick={() => handleAction(req.id, 'paid')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                            >
                              To'landi
                            </button>
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              onClick={() => handleAction(req.id, 'rejected')}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-xl text-xs transition cursor-pointer"
                            >
                              Rad etish
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold">Yakunlangan</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
