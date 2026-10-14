import React from 'react';
import { ADMIN_MENU_ITEMS } from '../AdminSidebar';
import { Info, CheckCircle2, Shield, Settings } from 'lucide-react';

export default function GenericAdminSection({ sectionId }) {
  const item = ADMIN_MENU_ITEMS.find((m) => m.id === sectionId) || {
    label: "Bo'lim",
    icon: Info,
  };
  const Icon = item.icon;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{item.label}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              LiderShopAdmin tizimi • {item.label} boshqaruv moduli
            </p>
          </div>
        </div>

        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-200 flex items-center space-x-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Modul faol</span>
        </span>
      </div>

      <div className="bg-white p-12 rounded-xl border border-slate-200 shadow-2xs text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <Icon className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h3 className="font-bold text-base text-slate-800">
            {item.label} bo'limi tayyor holatda
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Ushbu bo'lim LiderShopAdmin tuzilmasiga muvofiq kiritildi. Backend tomonidan tegishli qo'shimcha endpointlar ochilishi bilan to'liq avtomatlashtiriladi.
          </p>
        </div>
      </div>
    </div>
  );
}
