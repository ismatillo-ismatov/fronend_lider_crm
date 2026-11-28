import React, { useState, useEffect } from 'react';
import { ordersService } from '../../services/ordersService';
import {
  Wallet,
  Hourglass,
  ShoppingCart,
  Clock,
  Truck,
  Check,
  CornerUpLeft,
  CheckCircle2,
  CheckCheck,
  Archive,
  Ban,
  PlusCircle,
  RefreshCw,
  ArrowUpRight,
  PhoneCall,
  Share2,
  AlertCircle,
} from 'lucide-react';

export default function LiderShopDashboard({ onSelectStatus, onGoToStreams, onGoToOffers }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const fetchStats = async (customFrom = fromDate, customTo = toDate) => {
    setLoading(true);
    setError('');
    try {
      const data = await ordersService.getDashboardStats({
        from_date: customFrom,
        to_date: customTo,
      });
      setDashboardData(data);
    } catch (err) {
      console.error('Dashboard stats fetch error:', err);
      const data = err.response?.data;
      const msg =
        data?.detail ||
        data?.error ||
        (typeof data === 'string' ? data : null) ||
        err.message ||
        "Statistika ma'lumotlarini yuklashda xatolik yuz berdi.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const handleSync = () => fetchStats();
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

  const stats = dashboardData?.statistics || {};
  const finances = dashboardData?.finances || {};

  const tiles = [
    {
      id: 'all',
      title: 'Barcha buyurtmalar',
      value: stats.total_orders ?? 0,
      icon: ShoppingCart,
      badge: 'bg-slate-900 text-white',
    },
    {
      id: 'new',
      title: 'Yangi buyurtmalar',
      value: stats.new_orders ?? 0,
      icon: PlusCircle,
      badge: 'bg-emerald-600 text-white',
    },
    {
      id: 'accepted',
      title: 'Qabul qilingan',
      value: stats.accepted_orders ?? 0,
      icon: CheckCircle2,
      badge: 'bg-blue-600 text-white',
    },
    {
      id: 'ready',
      title: 'Dostafkaga tayyor',
      value: stats.ready_orders ?? 0,
      icon: CheckCheck,
      badge: 'bg-amber-500 text-slate-950',
    },
    {
      id: 'delivering',
      title: 'Yetkazilmoqda',
      value: stats.delivering_orders ?? stats.deliveriting_orders ?? 0,
      icon: Truck,
      badge: 'bg-teal-600 text-white',
    },
    {
      id: 'delivered',
      title: 'Yetkazib berilgan',
      value: stats.delivered_orders ?? 0,
      icon: Check,
      badge: 'bg-emerald-500 text-white',
    },
    {
      id: 'later',
      title: 'Keyin oladi',
      value: stats.later_orders ?? 0,
      icon: Clock,
      badge: 'bg-indigo-600 text-white',
    },
    {
      id: 'hold',
      title: 'Hold buyurtmalar',
      value: stats.hold_orders ?? 0,
      icon: Hourglass,
      badge: 'bg-orange-500 text-white',
    },
    {
      id: 'calback',
      title: 'Qayta aloqa',
      value: stats.callback_orders ?? stats.calback_orders ?? 0,
      icon: PhoneCall,
      badge: 'bg-cyan-600 text-white',
    },
    {
      id: 'archived',
      title: 'Arxiv buyurtmalar',
      value: stats.archived_orders ?? 0,
      icon: Archive,
      badge: 'bg-slate-700 text-white',
    },
    {
      id: 'returned',
      title: 'Qaytib kelgan',
      value: stats.returned_orders ?? 0,
      icon: CornerUpLeft,
      badge: 'bg-red-600 text-white',
    },
    {
      id: 'canceled',
      title: 'Bekor qilingan',
      value: stats.canceled_orders ?? 0,
      icon: Ban,
      badge: 'bg-rose-600 text-white',
    },
  ];

  const mainBalanceVal = finances.main_balance ?? finances.main_balances ?? 0;
  const holdBalanceVal = finances.hold_balance ?? 0;
  const paidAmountVal = finances.paid_amount ?? 0;
  const pendingPayoutsVal = finances.pending_payouts ?? 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Executive Hero & Date Filter */}
      <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 shadow-xl border border-slate-800 space-y-6 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30">
                Reklamachi & Targetolog Kabineti
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white m-0">
              Moliyaviy va Operatsion Hisobot
            </h2>
            <p className="text-xs text-slate-400">
              Barcha oqimlar, balanslar va 11 ta buyurtma statuslari bo'yicha jonli ko'rsatkichlar
            </p>
          </div>

          <div className="self-start sm:self-auto flex flex-wrap items-center gap-2.5">
            {onGoToStreams && (
              <button
                type="button"
                onClick={onGoToStreams}
                className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                <Share2 className="w-4 h-4" />
                <span>+ Yangi oqim yaratish</span>
              </button>
            )}
            <button
              onClick={() => fetchStats(fromDate, toDate)}
              title="Yangilash"
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Yangilash</span>
            </button>
          </div>
        </div>

        {/* Date Filter Bar inside Hero */}
        <div className="relative z-10 pt-5 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Boshlanish sanasi (from_date)
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 text-xs font-semibold text-white px-3.5 py-2.5 rounded-xl focus:outline-hidden focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-5 space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tugash sanasi (to_date)
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 text-xs font-semibold text-white px-3.5 py-2.5 rounded-xl focus:outline-hidden focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-2 flex items-center space-x-2">
            <button
              type="button"
              onClick={() => fetchStats(fromDate, toDate)}
              className="flex-1 py-2.5 px-4 bg-white hover:bg-emerald-400 text-slate-950 text-xs font-extrabold rounded-xl transition cursor-pointer"
            >
              Filtr
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                fetchStats('', '');
              }}
              className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Four Financial Balances Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-6 rounded-3xl shadow-lg flex items-center justify-between">
          <div className="space-y-2 z-10">
            <span className="text-[11px] font-bold text-emerald-100 uppercase tracking-widest block">
              Asosiy balans
            </span>
            <div className="flex items-baseline space-x-1.5">
              <p className="text-3xl sm:text-4xl font-black tracking-tight">
                {Number(mainBalanceVal).toLocaleString()}
              </p>
              <span className="px-2 py-0.5 rounded-lg bg-white/15 text-xs font-bold">so&apos;m</span>
            </div>
            <p className="text-[10px] text-emerald-100/80">Yechishga tayyor sof balans</p>
          </div>
          <div className="opacity-20 pointer-events-none">
            <Wallet className="w-16 h-16 stroke-[1.5]" />
          </div>
        </div>

        <div className="relative overflow-hidden bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-lg flex items-center justify-between">
          <div className="space-y-2 z-10">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest block">
              Hold balans
            </span>
            <div className="flex items-baseline space-x-1.5">
              <p className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                {Number(holdBalanceVal).toLocaleString()}
              </p>
              <span className="px-2 py-0.5 rounded-lg bg-amber-400/15 text-amber-300 text-xs font-bold border border-amber-400/30">
                so&apos;m
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Jarayondagi 7 ta status</p>
          </div>
          <div className="opacity-15 pointer-events-none text-amber-400">
            <Hourglass className="w-16 h-16 stroke-[1.5]" />
          </div>
        </div>

        <div className="relative overflow-hidden bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-2 z-10">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">
              Kutilayotgan to&apos;lovlar
            </span>
            <div className="flex items-baseline space-x-1.5">
              <p className="text-3xl sm:text-4xl font-black tracking-tight text-amber-600">
                {Number(pendingPayoutsVal).toLocaleString()}
              </p>
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
                so&apos;m
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Pending payout so&apos;rovlari</p>
          </div>
          <div className="text-amber-500/20 pointer-events-none">
            <Clock className="w-16 h-16 stroke-[1.5]" />
          </div>
        </div>

        <div className="relative overflow-hidden bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-2 z-10">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">
              To&apos;lab berilgan
            </span>
            <div className="flex items-baseline space-x-1.5">
              <p className="text-3xl sm:text-4xl font-black tracking-tight text-emerald-600">
                {Number(paidAmountVal).toLocaleString()}
              </p>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                so&apos;m
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Tasdiqlangan to'lovlar</p>
          </div>
          <div className="text-emerald-500/20 pointer-events-none">
            <CheckCircle2 className="w-16 h-16 stroke-[1.5]" />
          </div>
        </div>
      </div>

      {/* Grid of 12 Status Cards (All + 11 Statuses) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;

          return (
            <div
              key={tile.id}
              onClick={() => onSelectStatus && onSelectStatus(tile.id)}
              className="bg-white border border-slate-200/90 hover:border-emerald-500 p-5 rounded-3xl shadow-2xs hover:shadow-xl hover:shadow-emerald-950/5 space-y-4 cursor-pointer group transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-10 h-10 rounded-2xl ${tile.badge} flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-4 h-4 stroke-[2.2]" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </div>

              <div>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
                  {tile.value}
                </p>
                <p className="text-xs text-slate-500 leading-snug mt-1 font-bold line-clamp-2">
                  {tile.title}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
