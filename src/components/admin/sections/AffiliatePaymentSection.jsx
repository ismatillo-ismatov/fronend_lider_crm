import React, { useState, useEffect } from 'react';
import { paymentsService } from '../../../services/paymentsService';
import {
  computeAffiliateBalances,
  ordersService,
  roundCurrency,
} from '../../../services/ordersService';
import { usersService } from '../../../services/usersService';
import { formatCardNumber } from '../../../utils/orderStatusConfig';
import {
  CreditCard,
  Wallet,
  Hourglass,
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

const CARD_ERROR_MSG = "Karta raqami aniq 16 ta raqamdan iborat bo'lishi kerak!";

export default function AffiliatePaymentSection({ showForm = true }) {
  const [finances, setFinances] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Form states
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [backendCardDetail, setBackendCardDetail] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [dashData, reqData, ordersData, usersData] = await Promise.all([
        ordersService.getDashboardStats().catch(() => null),
        paymentsService.getPaymentRequests().catch(() => []),
        ordersService.getOrders().catch(() => []),
        usersService.getUsers().catch(() => []),
      ]);
      const allReqs = Array.isArray(reqData) ? reqData : reqData?.results || [];
      const allOrders = Array.isArray(ordersData)
        ? ordersData
        : ordersData?.results || [];
      const userList = Array.isArray(usersData) ? usersData : [];
      const currentUserProfile = userList.length === 1 ? userList[0] : null;

      const computedAff = computeAffiliateBalances(
        allOrders,
        allReqs,
        null,
        currentUserProfile
      );

      if (dashData?.finances) {
        setFinances({
          ...dashData.finances,
          main_balance:
            dashData.finances.main_balance ??
            dashData.finances.main_balances ??
            computedAff.availableBalance,
          main_balances:
            dashData.finances.main_balance ??
            dashData.finances.main_balances ??
            computedAff.availableBalance,
          hold_balance: dashData.finances.hold_balance ?? computedAff.holdBalance,
          paid_amount: dashData.finances.paid_amount || computedAff.paidAmount,
          pending_payouts:
            dashData.finances.pending_payouts || computedAff.pendingPayouts,
        });
      } else {
        setFinances({
          main_balance: computedAff.availableBalance,
          main_balances: computedAff.availableBalance,
          hold_balance: computedAff.holdBalance,
          paid_amount: computedAff.paidAmount,
          pending_payouts: computedAff.pendingPayouts,
        });
      }
      setRequests(computedAff.ownRequests);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll(false);
    const handleSync = () => fetchAll(true);
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('payments:updated', handleSync);
    window.addEventListener('users:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('payments:updated', handleSync);
      window.removeEventListener('users:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  const computedPending = roundCurrency(
    requests
      .filter((r) => r.status === 'pending')
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
  );
  const computedPaid = roundCurrency(
    requests
      .filter((r) => r.status === 'paid')
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
  );

  const availableBalance = roundCurrency(
    finances.main_balance ?? finances.main_balances ?? 0
  );
  const holdBalance = roundCurrency(finances.hold_balance ?? 0);
  const paidAmount = roundCurrency(finances.paid_amount || computedPaid || 0);
  const pendingPayouts = roundCurrency(
    finances.pending_payouts || computedPending || 0
  );

  const displayedRequests = requests.filter((r) => {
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

    if (availableBalance > 0 && numAmount > availableBalance) {
      setFormError(
        `So'ralayotgan summa mavjud balansdan (${availableBalance.toLocaleString()} so'm) katta bo'lmasligi kerak!`
      );
      return;
    }

    setSubmitting(true);
    try {
      await paymentsService.createPaymentRequest({
        card_number: cleanedCard,
        card_holder: cardHolder.trim() || undefined,
        amount: numAmount,
      });
      setFormSuccess("To'lov so'rovi muvaffaqiyatli yuborildi! Admin tasdiqlashini kuting.");
      setCardNumber('');
      setCardHolder('');
      setAmount('');
      fetchAll(true);
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      let resolvedErrorMsg = '';
      if (typeof data === 'string' && data.trim()) {
        resolvedErrorMsg = data.trim();
        setFormError(resolvedErrorMsg);
      } else if (typeof data === 'object' && data !== null) {
        const cardErr = Array.isArray(data.card_number)
          ? data.card_number[0]
          : data.card_number;
        if (cardErr) {
          setFormError(CARD_ERROR_MSG);
          if (String(cardErr) !== CARD_ERROR_MSG) {
            setBackendCardDetail(String(cardErr));
          }
        } else {
          const msg =
            data.detail ||
            data.error ||
            data.message ||
            data.non_field_errors?.[0] ||
            data.amount?.[0] ||
            JSON.stringify(data);
          resolvedErrorMsg = String(msg);
          setFormError(resolvedErrorMsg);
        }
      } else if (err.response?.status === 400) {
        setFormError(CARD_ERROR_MSG);
      } else {
        setFormError("So'rov yuborishda xatolik yuz berdi.");
      }

      if (resolvedErrorMsg) {
        const matchBal = resolvedErrorMsg.match(
          /mavjud\s+balans[:\s]+([0-9]+(?:[.,][0-9]+)?)/i
        );
        if (matchBal && matchBal[1]) {
          const exactBackendBal = roundCurrency(
            parseFloat(matchBal[1].replace(',', '.'))
          );
          if (!Number.isNaN(exactBackendBal) && exactBackendBal >= 0) {
            setFinances((prev) => ({
              ...prev,
              main_balance: exactBackendBal,
              main_balances: exactBackendBal,
            }));
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const cardPreviewAmount =
    amount !== '' && amount !== null && amount !== undefined
      ? roundCurrency(parseFloat(amount) || 0)
      : availableBalance;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Financial KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-5 rounded-3xl shadow-md flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">
              Mavjud Asosiy Balans
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {availableBalance.toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-emerald-100/80">Yechish uchun ochiq</p>
          </div>
          <div className="w-11 h-11 bg-white/15 rounded-2xl flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-md flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
              Hold Balans
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {holdBalance.toLocaleString()} <span className="text-sm font-bold text-amber-300">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-400">Jarayondagi buyurtmalar</p>
          </div>
          <div className="w-11 h-11 bg-amber-400/15 text-amber-400 rounded-2xl flex items-center justify-center border border-amber-400/20">
            <Hourglass className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Kutilayotgan To&apos;lovlar
            </span>
            <p className="text-2xl sm:text-3xl font-black text-amber-600">
              {pendingPayouts.toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-500">Pending so&apos;rovlar</p>
          </div>
          <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center border border-amber-200">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Jami To&apos;lab Berilgan
            </span>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600">
              {paidAmount.toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-500">Tasdiqlangan payoutlar</p>
          </div>
          <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-200">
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
                <h3 className="text-base font-extrabold text-slate-900">Kartaga Pul Yechish</h3>
                <p className="text-xs text-slate-500">16 xonali Uzcard / Humo karta raqamini kiriting</p>
              </div>
            </div>

            {/* Interactive Virtual Bank Card Preview */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white p-5 space-y-5 shadow-lg relative overflow-hidden border border-slate-800">
              <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 flex items-center space-x-1">
                  <Sparkles className="w-3 h-3" />
                  <span>LiderMarket Payout Card</span>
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
                  <span className="text-[9px] uppercase text-slate-400 block">Summa</span>
                  <span className="font-extrabold text-emerald-400">
                    {Number(cardPreviewAmount || 0).toLocaleString()} so&apos;m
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
                  Karta Egasi (Ism Familiya)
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
                    onClick={() => setAmount(String(availableBalance))}
                    className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    Maksimal: {availableBalance.toLocaleString()} so&apos;m
                  </button>
                </div>
                <div className="relative">
                  <Banknote className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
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
                    <span>To'lov So'rovini Yuborish</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Payment Requests / Balance History Table */}
        <div className={`${showForm ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                To'lov So'rovlari va Balans Tarixi
              </h3>
              <p className="text-xs text-slate-500">
                Yuborilgan barcha payout so'rovlari va ularning holati
              </p>
            </div>

            <div className="flex items-center space-x-2">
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
          ) : displayedRequests.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs font-medium">
              Hozircha to&apos;lov so&apos;rovlari mavjud emas.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px]">
                  <tr>
                    <th className="px-4 py-3.5">ID</th>
                    <th className="px-4 py-3.5">Karta Raqami</th>
                    <th className="px-4 py-3.5">Summa</th>
                    <th className="px-4 py-3.5">Holati</th>
                    <th className="px-4 py-3.5">Izoh</th>
                    <th className="px-4 py-3.5">Sana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedRequests.map((req) => {
                    const st = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
                    const Icon = st.icon;
                    const dateStr = req.created_at
                      ? new Date(req.created_at).toLocaleString()
                      : '—';

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3.5 font-extrabold text-slate-900">#{req.id}</td>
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
                        <td className="px-4 py-3.5 font-black text-slate-900 text-sm whitespace-nowrap">
                          {Number(req.amount || 0).toLocaleString()} so&apos;m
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
