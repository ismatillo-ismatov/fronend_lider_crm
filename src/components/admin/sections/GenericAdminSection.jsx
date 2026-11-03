import React, { useState, useEffect } from 'react';
import { ADMIN_MENU_ITEMS, LIDERSHOP_MENU_ITEMS } from '../../../utils/adminMenus';
import { ordersService } from '../../../services/ordersService';
import { productsService } from '../../../services/productsService';
import {
  Info,
  CheckCircle2,
  Trophy,
  Sparkles,
  Flame,
  Eye,
  ShoppingBag,
  Share2,
} from 'lucide-react';

export default function GenericAdminSection({ sectionId }) {
  const allMenus = [...ADMIN_MENU_ITEMS, ...LIDERSHOP_MENU_ITEMS];
  const item = allMenus.find((m) => m.id === sectionId) || {
    label: 'Modul',
    icon: Info,
  };
  const Icon = item.icon;

  const [orders, setOrders] = useState([]);
  const [streams, setStreams] = useState([]);

  useEffect(() => {
    if (sectionId === 'contest') {
      Promise.all([
        ordersService.getOrders().catch(() => []),
        productsService.getStreams().catch(() => []),
      ]).then(([ordData, strData]) => {
        setOrders(Array.isArray(ordData) ? ordData : ordData?.results || []);
        setStreams(Array.isArray(strData) ? strData : strData?.results || []);
      });
    }
  }, [sectionId]);

  if (sectionId === 'contest') {
    const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
    const totalViews = streams.reduce(
      (sum, s) => sum + Number(s.views ?? s.visits_count ?? 0),
      0
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Targetologlar Konkursi</span>
            </div>
            <h2 className="text-2xl font-extrabold text-white">
              Faol Reklamachilar va Sovrin Jamg&apos;armasi
            </h2>
            <p className="text-xs text-slate-400 max-w-xl">
              Har bir yetkazib berilgan (`delivered`) buyurtma va faol oqimlar bo&apos;yicha ballar avtomatik hisoblanadi.
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Flame className="w-7 h-7" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Sizning Oqimlaringiz
              </span>
              <p className="text-3xl font-black text-slate-900 mt-1">{streams.length}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <Share2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Oqim Ko&apos;rishlari
              </span>
              <p className="text-3xl font-black text-blue-600 mt-1">
                {totalViews.toLocaleString()}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Tasdiqlangan Sotuvlar
              </span>
              <p className="text-3xl font-black text-emerald-600 mt-1">{deliveredCount}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-950 text-emerald-400 flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{item.label}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              LiderMarket CRM • {item.label} boshqaruv moduli
            </p>
          </div>
        </div>

        <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200 flex items-center space-x-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Modul faol</span>
        </span>
      </div>

      <div className="bg-white p-14 rounded-3xl border border-slate-200/90 shadow-2xs text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h3 className="font-extrabold text-base text-slate-900">{item.label}</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Ushbu bo&apos;lim ma&apos;lumotlari tizim bazasi bilan sinxronlangan.
          </p>
        </div>
      </div>
    </div>
  );
}
