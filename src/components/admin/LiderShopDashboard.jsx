import React, { useState, useEffect } from 'react';
import { ordersService } from '../../services/ordersService';
import {
  BarChart3,
  Calendar,
  Wallet,
  Hourglass,
  ShoppingCart,
  Clock,
  Truck,
  Check,
  CornerUpLeft,
  CheckCircle2,
  RotateCcw,
  CheckCheck,
  Settings,
  Archive,
  Ban,
  PlusCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';

export default function LiderShopDashboard({ onSelectStatus }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState('2026-09-29');
  const [toDate, setToDate] = useState('2026-10-14');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await ordersService.getDashboardStats();
      setDashboardData(data);
    } catch (err) {
      console.error('Dashboard stats fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const stats = dashboardData?.statistics || {};
  const finances = dashboardData?.finances || {};

  // Status tiles config matching the exact screenshot
  const tiles = [
    {
      id: 'all',
      title: 'Barcha buyurtmalar',
      value: stats.total_orders ?? 0,
      icon: ShoppingCart,
      iconBg: 'bg-[#0d8a7c]',
    },
    {
      id: 'new',
      title: 'Yangi buyurtmalar',
      value: stats.new_orders ?? 0,
      icon: PlusCircle,
      iconBg: 'bg-[#1b44c8]',
    },
    {
      id: 'delivering',
      title: 'Yetkazib berilayotgan buyurtmalar',
      value: stats.deliveriting_orders ?? stats.delivering_orders ?? 0,
      icon: Truck,
      iconBg: 'bg-[#6b21a8]',
    },
    {
      id: 'archived',
      title: 'Sotilgan buyurtmalar',
      value: stats.archived_orders ?? 0,
      icon: Check,
      iconBg: 'bg-[#059669]',
    },
    {
      id: 'returned',
      title: 'Qaytarilgan buyurtmalar',
      value: stats.returned_orders ?? 0,
      icon: CornerUpLeft,
      iconBg: 'bg-[#dc2626]',
    },
    {
      id: 'courier_delivered',
      title: 'Kuryer yetkazdi',
      value: 0,
      icon: CheckCircle2,
      iconBg: 'bg-[#0d8a7c]',
    },
    {
      id: 'courier_returned',
      title: 'Kuryer qaytardi',
      value: 0,
      icon: RotateCcw,
      iconBg: 'bg-[#dc2626]',
    },
    {
      id: 'ready',
      title: 'Ready to delivery orders',
      value: stats.ready_orders ?? 0,
      icon: CheckCheck,
      iconBg: 'bg-[#db2777]',
    },
    {
      id: 'preparing',
      title: 'Tayyorlanmoqda buyurtmalar',
      value: 0,
      icon: Settings,
      iconBg: 'bg-[#0891b2]',
    },
    {
      id: 'hold',
      title: 'Hold buyurtmalar',
      value: stats.hold_orders ?? 0,
      icon: Clock,
      iconBg: 'bg-[#d97706]',
    },
    {
      id: 'postponed',
      title: 'Keyin olinadigan buyurtmalar',
      value: 0,
      icon: Clock,
      iconBg: 'bg-[#475569]',
    },
    {
      id: 'archive_alt',
      title: 'Arxiv buyurtmalar',
      value: stats.archived_orders ?? 0,
      icon: Archive,
      iconBg: 'bg-[#475569]',
    },
    {
      id: 'cancelled',
      title: "Qayta jo'natilgan buyurtmalar",
      value: 0,
      icon: Ban,
      iconBg: 'bg-[#475569]',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Purple Hero Banner matching screenshot */}
      <div className="rounded-2xl bg-gradient-to-r from-[#291771] to-[#3a2099] text-white p-6 sm:p-7 shadow-lg flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-indigo-300" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white m-0">
              Dashboard
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-indigo-200">
            Tizim statistikasi va faollik ko'rsatkichlari
          </p>
        </div>

        <button
          onClick={fetchStats}
          title="Yangilash"
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* 2. Date Filter Bar matching screenshot */}
      <div className="bg-[#141d2b] border border-[#1d293d] p-5 rounded-2xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#7e8d9f]">
              FROM DATE
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#0d141f] border border-[#223044] text-xs text-white px-3.5 py-2.5 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#7e8d9f]">
              TO DATE
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#0d141f] border border-[#223044] text-xs text-white px-3.5 py-2.5 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-2 flex items-center space-x-2">
            <button
              type="button"
              onClick={fetchStats}
              className="flex-1 py-2.5 px-4 bg-[#1b44c8] hover:bg-[#1638a8] text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Filtr
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate('2026-09-29');
                setToDate('2026-10-14');
                fetchStats();
              }}
              className="flex-1 py-2.5 px-4 bg-[#223044] hover:bg-[#2d3e58] text-[#8e9aa8] hover:text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* 3. Two Large Balances Cards matching screenshot */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Asosiy balans (Royal Blue) */}
        <div className="relative overflow-hidden bg-[#1c2ab4] text-white p-6 rounded-2xl shadow-md flex items-center justify-between">
          <div className="space-y-3 z-10">
            <span className="text-xs font-medium text-blue-100 uppercase tracking-wide">
              Asosiy balans
            </span>
            <div className="space-y-1">
              <p className="text-4xl font-extrabold tracking-tight">
                {Number(finances.main_balances ?? 0).toLocaleString()}
              </p>
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/15 text-[11px] font-semibold">
                so'm
              </span>
            </div>
          </div>

          {/* Watermark Icon */}
          <div className="opacity-20 pointer-events-none pr-4">
            <Wallet className="w-20 h-20 stroke-[1.5]" />
          </div>
        </div>

        {/* hold balans (Deep Teal) */}
        <div className="relative overflow-hidden bg-[#0c7c6e] text-white p-6 rounded-2xl shadow-md flex items-center justify-between">
          <div className="space-y-3 z-10">
            <span className="text-xs font-medium text-teal-100 uppercase tracking-wide">
              hold balans
            </span>
            <div className="space-y-1">
              <p className="text-4xl font-extrabold tracking-tight">
                {Number(finances.hold_balance ?? 0).toLocaleString()}
              </p>
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/15 text-[11px] font-semibold">
                so'm
              </span>
            </div>
          </div>

          {/* Watermark Icon */}
          <div className="opacity-20 pointer-events-none pr-4">
            <Hourglass className="w-20 h-20 stroke-[1.5]" />
          </div>
        </div>
      </div>

      {/* 4. Grid of 13 Status Cards (5 cols) matching screenshot */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;

          return (
            <div
              key={tile.id}
              onClick={() => onSelectStatus && onSelectStatus(tile.id)}
              className="bg-[#141d2b] border border-[#1d293d] hover:border-blue-500/50 p-4 rounded-2xl shadow-2xs space-y-3 cursor-pointer group transition-all"
            >
              <div
                className={`w-9 h-9 rounded-xl ${tile.iconBg} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
              >
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>

              <div>
                <p className="text-2xl font-black text-white group-hover:text-blue-400 transition-colors">
                  {tile.value}
                </p>
                <p className="text-[11px] text-[#7e8d9f] leading-snug mt-0.5 font-medium line-clamp-2">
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
