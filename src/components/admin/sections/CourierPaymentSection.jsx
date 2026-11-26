import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { paymentsService } from '../../../services/paymentsService';
import {
  computeCourierBalances,
  computeOperatorBalances,
  ordersService,
} from '../../../services/ordersService';
import { decodeJwtPayload } from '../../../utils/authStorage';
import { formatCardNumber } from '../../../utils/orderStatusConfig';
import {
  CreditCard,
  Wallet,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  RefreshCw,
  AlertCircle,
  Loader2,
  User,
  Banknote,
  Sparkles,
  Truck,
  Headphones,
} from 'lucide-react';

const STATUS_BADGE = {
  pending: {
    label: 'Kutilmoqda',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  paid: {
    label: "To'landi",
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rad etildi',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

const CARD_ERROR_MSG = "Karta raqami aniq 16 ta raqamdan iborat bo'lishi kerak!";

function extractBackendErrorMessage(err, fallbackMsg) {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }
  if (data && typeof data === 'object') {
    if (data.detail) return String(data.detail);
    if (data.error) return String(data.error);
    if (data.message) return String(data.message);
    if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
      return String(data.non_field_errors[0]);
    }
    if (typeof data.non_field_errors === 'string') {
      return data.non_field_errors;
    }
    for (const field of ['card_number', 'card_holder', 'amount']) {
      if (data[field]) {
        const val = Array.isArray(data[field]) ? data[field][0] : data[field];
        if (val) return String(val);
      }
    }
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey];
      if (val) return `${firstKey}: ${String(val)}`;
    }
  }
  return err?.message || fallbackMsg;
}

export default function CourierPaymentSection({
  showForm = true,
  initialOrders = null,
  onDataUpdated = null,
  role = null,
}) {
  const { user } = useAuth();
  const [orders, setOrders] = useState(Array.isArray(initialOrders) ? initialOrders : []);
  const [allRequests, setAllRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Form states
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [backendCardDetail, setBackendCardDetail] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const jwtClaims = user?.token ? decodeJwtPayload(user.token) : null;
  const currentUserId = user?.id ?? jwtClaims?.user_id ?? null;
  const currentUsername = String(user?.username || '').trim().toLowerCase();

  const rawUserRole = String(user?.role || '').trim().toLowerCase();
  const isOperatorPath =
    typeof window !== 'undefined' &&
    window.location.pathname.toLowerCase().startsWith('/operator');
  const effectiveRole =
    role ||
    (rawUserRole === 'operator' || rawUserRole === 'oprator'
      ? 'operator'
      : rawUserRole === 'courier' || rawUserRole === 'kuryer'
      ? 'courier'
      : isOperatorPath
      ? 'operator'
      : 'courier');
  const isOperator = effectiveRole === 'operator';
  const roleLabel = isOperator ? 'Operator' : 'Kuryer';
  const EarnedIcon = isOperator ? Headphones : Truck;

  const ensureWorkerLinkedOnDeliveredOrders = async (ordersList) => {
    if (!currentUserId) return ordersList;
    const rawRole = String(user?.role || '').trim().toLowerCase();

    const completed = (Array.isArray(ordersList) ? ordersList : []).filter((o) => {
      const st = String(o?.status || '').trim().toLowerCase();
      return st === 'delivered' || st === 'archived';
    });

    if (isOperator && (rawRole === 'operator' || rawRole === 'oprator')) {
      const alreadyHasAssigned = completed.some((o) => {
        const rawOp = o?.operator ?? o?.operator_id;
        const opId = rawOp && typeof rawOp === 'object' ? rawOp.id ?? rawOp.pk : rawOp;
        const opUname = String(
          o?.operator_username ||
            (rawOp && typeof rawOp === 'object' ? rawOp.username : '') ||
            ''
        )
          .trim()
          .toLowerCase();
        return (
          String(opId ?? '') === String(currentUserId) ||
          (currentUsername && opUname === currentUsername)
        );
      });
      if (alreadyHasAssigned) return ordersList;

      const unassignedCompleted = completed.filter(
        (o) => !o?.operator && !o?.operator_id && !o?.operator_username
      );
      if (unassignedCompleted.length === 0) return ordersList;

      await Promise.all(
        unassignedCompleted.map((o) =>
          ordersService
            .updateOrder(o.pk || o.id, { operator: Number(currentUserId) })
            .catch(() => null)
        )
      );

      const refreshed = await ordersService.getOrders().catch(() => ordersList);
      return Array.isArray(refreshed) ? refreshed : ordersList;
    }

    if (rawRole !== 'courier' && rawRole !== 'kuryer') return ordersList;

    const alreadyHasAssigned = completed.some(
      (o) => String(o?.courier ?? o?.courier_id ?? '') === String(currentUserId)
    );
    if (alreadyHasAssigned) return ordersList;

    const unassignedCompleted = completed.filter(
      (o) => !o?.courier && !o?.courier_id && !o?.courier_username
    );
    if (unassignedCompleted.length === 0) return ordersList;

    await Promise.all(
      unassignedCompleted.map((o) =>
        ordersService
          .updateOrder(o.pk || o.id, { courier: Number(currentUserId) })
          .catch(() => null)
      )
    );

    const refreshed = await ordersService.getOrders().catch(() => ordersList);
    return Array.isArray(refreshed) ? refreshed : ordersList;
  };

  const fetchAll = async (silent = false) => {
    if (!silent) setLoading(true);
    setFetchError('');
    try {
      const [ordersData, reqData] = await Promise.all([
        ordersService.getOrders(),
        paymentsService.getPaymentRequests(),
      ]);
      const normalizedOrders = await ensureWorkerLinkedOnDeliveredOrders(
        Array.isArray(ordersData) ? ordersData : []
      );
      setOrders(normalizedOrders);
      setAllRequests(Array.isArray(reqData) ? reqData : reqData?.results || []);
    } catch (err) {
      console.error(err);
      setFetchError(
        extractBackendErrorMessage(
          err,
          "Moliya va to'lov so'rovlarini yuklashda xatolik yuz berdi."
        )
      );
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const handleSync = () => fetchAll(true);
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('payments:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('payments:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [user?.username]);

  useEffect(() => {
    if (Array.isArray(initialOrders) && initialOrders.length > 0) {
      setOrders(initialOrders);
    }
  }, [initialOrders]);

  const {
    totalEarned,
    pendingPayouts,
    paidAmount,
    availableBalance,
    deliveredCount,
    ownRequests,
  } = isOperator
    ? computeOperatorBalances(orders, allRequests, user)
    : computeCourierBalances(orders, allRequests, user);

  const filteredRequests = ownRequests.filter((r) => {
    if (!statusFilter || statusFilter === 'all') return true;
    return String(r?.status || '').trim().toLowerCase() === statusFilter;
  });

  const handleCardNumberChange = (e) => {
    const rawVal = e.target.value;
    const cleaned = rawVal.replace(/\s+/g, '');
    const formatted = /^\d+$/.test(cleaned)
      ? cleaned.replace(/(\d{4})(?=\d)/g, '$1 ')
      : rawVal;
    setCardNumber(formatted);
    setBackendCardDetail('');
    setFormSuccess('');

    if (cleaned.length > 0 && !/^\d{16}$/.test(cleaned)) {
      setFormError(CARD_ERROR_MSG);
    } else {
      setFormError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setBackendCardDetail('');
    setFormSuccess('');

    const cleanedCard = cardNumber.replace(/\s+/g, '');
    if (!/^\d{16}$/.test(cleanedCard)) {
      setFormError(CARD_ERROR_MSG);
      return;
    }

    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      setFormError("Yechish summasini to'g'ri kiriting!");
      return;
    }

    setSubmitting(true);
    try {
      await ensureWorkerLinkedOnDeliveredOrders(orders);
      const payload = {
        card_number: cleanedCard,
        card_holder:
          cardHolder.trim() || user?.username || (isOperator ? 'OPERATOR' : 'KURYER'),
        amount: numAmount,
      };
      await paymentsService.createPaymentRequest(payload);
      setFormSuccess(
        "Pul yechish so'rovi muvaffaqiyatli yuborildi! Superadmin tasdiqlashini kuting."
      );
      setCardNumber('');
      setCardHolder('');
      setAmount('');
      await fetchAll(true);
      if (onDataUpdated) {
        onDataUpdated();
      }
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      if (typeof data === 'object' && data !== null) {
        const cardErr = Array.isArray(data.card_number)
          ? data.card_number[0]
          : data.card_number;
        if (cardErr) {
          setFormError(String(cardErr));
          if (String(cardErr) !== CARD_ERROR_MSG) {
            setBackendCardDetail(String(cardErr));
          }
        } else {
          setFormError(
            extractBackendErrorMessage(err, "Pul yechish so'rovini yuborishda xatolik yuz berdi.")
          );
        }
      } else {
        setFormError(
          extractBackendErrorMessage(err, "Pul yechish so'rovini yuborishda xatolik yuz berdi.")
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {fetchError && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center space-x-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* 4 Courier Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Asosiy balans (Yechib olish mumkin) */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-5 rounded-3xl shadow-md flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest block">
              Asosiy balans (Yechib olish mumkin)
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {Number(availableBalance).toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-emerald-100/80">
              Jami topilgan - (Kutilayotgan + To&apos;lab berilgan)
            </p>
          </div>
          <div className="w-11 h-11 bg-white/15 rounded-2xl flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* 2. Jami topilgan (Yetkazilgan buyurtmalardan) */}
        <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-md flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">
              Jami topilgan (Yetkazilgan buyurtmalardan)
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {Number(totalEarned).toLocaleString()} <span className="text-sm font-bold text-slate-300">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-400">
              Yetkazilgan ({deliveredCount} ta delivered / archived)
            </p>
          </div>
          <div className="w-11 h-11 bg-emerald-400/15 text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-400/20 shrink-0">
            <EarnedIcon className="w-5 h-5" />
          </div>
        </div>

        {/* 3. Kutilayotgan to'lovlar */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Kutilayotgan to&apos;lovlar
            </span>
            <p className="text-2xl sm:text-3xl font-black text-amber-600">
              {Number(pendingPayouts).toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-500">Kutilmoqda (pending) so&apos;rovlar</p>
          </div>
          <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center border border-amber-200 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* 4. To'lab berilgan */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              To&apos;lab berilgan
            </span>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600">
              {Number(paidAmount).toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-500">Tasdiqlangan (paid) to&apos;lovlar</p>
          </div>
          <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-200 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Grid: Payout Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {showForm && (
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-5 h-fit">
            <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
              <div className="w-11 h-11 rounded-2xl bg-slate-950 text-emerald-400 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Moliya / Kartaga Pul Yechish
                </h3>
                <p className="text-xs text-slate-500">
                  16 xonali Uzcard / Humo karta raqamini kiriting
                </p>
              </div>
            </div>

            {/* Interactive Virtual Bank Card Preview */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white p-5 space-y-5 shadow-lg relative overflow-hidden border border-slate-800">
              <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 flex items-center space-x-1">
                  <Sparkles className="w-3 h-3" />
                  <span>LiderMarket • {roleLabel} Payout Card</span>
                </span>
                <CreditCard className="w-5 h-5 text-slate-400" />
              </div>

              <div className="font-mono text-lg sm:text-xl font-bold tracking-widest text-white">
                {cardNumber ? formatCardNumber(cardNumber) : '•••• •••• •••• ••••'}
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <div>
                  <span className="text-[9px] uppercase text-slate-400 block">Karta egasi</span>
                  <span className="font-bold uppercase tracking-wider text-slate-200">
                    {cardHolder || 'ISM FAMILIYA'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase text-slate-400 block">Yechish summasi</span>
                  <span className="font-extrabold text-emerald-400">
                    {Number(amount || 0).toLocaleString()} so&apos;m
                  </span>
                </div>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center space-x-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <div>
                  <span>{formError}</span>
                  {backendCardDetail && (
                    <span className="block text-[11px] text-red-600/80 mt-0.5">
                      {backendCardDetail}
                    </span>
                  )}
                </div>
              </div>
            )}

            {formSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Karta Raqami (16 ta raqam) *
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="8600 0000 0000 0000"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Karta Egasi (Ism Familiya) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Masalan: ALISHER NAVOIY"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold uppercase focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Yechish Summasi (so&apos;m) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setAmount(String(Math.max(0, availableBalance)))}
                    className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    Maksimal: {Math.max(0, availableBalance).toLocaleString()} so&apos;m
                  </button>
                </div>
                <div className="relative">
                  <Banknote className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="number"
                    step="1000"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={isOperator ? '4000' : '30000'}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-extrabold focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Pul Yechish So&apos;rovini Yuborish</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Payment Requests / Balance History Table */}
        <div
          className={`${
            showForm ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Pul Yechish So&apos;rovlari Tarixi
              </h3>
              <p className="text-xs text-slate-500">
                {roleLabel} tomonidan yuborilgan barcha to&apos;lov so&apos;rovlari va ularning holati
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'all', label: 'Barchasi' },
                  { id: 'pending', label: 'Kutilmoqda' },
                  { id: 'paid', label: "To'landi" },
                  { id: 'rejected', label: 'Rad etildi' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatusFilter(t.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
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
                type="button"
                onClick={() => fetchAll(false)}
                className="p-2 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
                title="Yangilash"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-2">
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" />
              <p className="text-xs font-semibold text-slate-500">Tarix yuklanmoqda...</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs font-medium">
              Hozircha to&apos;lov so&apos;rovlari mavjud emas.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px]">
                  <tr>
                    <th className="px-4 py-3.5">ID</th>
                    <th className="px-4 py-3.5">Summa</th>
                    <th className="px-4 py-3.5">Karta</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Izoh</th>
                    <th className="px-4 py-3.5">Sana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((req) => {
                    const st = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
                    const Icon = st.icon;
                    const dateStr = req.created_at
                      ? new Date(req.created_at).toLocaleString()
                      : '—';

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3.5 font-extrabold text-slate-900">#{req.id}</td>
                        <td className="px-4 py-3.5 font-black text-slate-900 text-sm whitespace-nowrap">
                          {Number(req.amount || 0).toLocaleString()} so&apos;m
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono font-bold text-slate-900">
                            {formatCardNumber(req.card_number)}
                          </p>
                          {req.card_holder && (
                            <p className="text-[10px] text-slate-400 font-semibold uppercase">
                              {req.card_holder}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${st.cls}`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{st.label}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-500 max-w-xs truncate">
                          {req.admin_comment || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-slate-400 text-[11px] whitespace-nowrap">
                          {dateStr}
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
    </div>
  );
}
