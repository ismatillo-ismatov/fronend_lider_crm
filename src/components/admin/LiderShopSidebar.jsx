import React from 'react';
import {
  LayoutDashboard,
  Monitor,
  Share2,
  Gem,
  ClipboardList,
  Inbox,
  Layers,
  Code,
  Globe,
  ChevronRight,
  ArrowUpRight,
  X,
} from 'lucide-react';

export const LIDERSHOP_MENU_ITEMS = [
  { id: 'dashboard', label: 'Analitika & Moliya', icon: LayoutDashboard },
  { id: 'offers', label: 'Offerlar katalogi', icon: Monitor },
  { id: 'streams', label: 'Reklama oqimlari', icon: Share2 },
  { id: 'payment', label: "To'lovlar", icon: Gem },
  { id: 'balance_history', label: 'Balans tarixi', icon: ClipboardList },
  { id: 'new_orders', label: 'Yangi buyurtmalar', icon: Inbox },
  { id: 'statistics', label: 'Audit & Statistika', icon: Layers, hasSubmenu: true },
  { id: 'api_docs', label: 'API hujjatlari', icon: Code },
  { id: 'contest', label: 'Konkurs', icon: Globe },
];

export default function LiderShopSidebar({
  activeMenu,
  setActiveMenu,
  isOpen,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-68 bg-slate-950 text-slate-400 flex flex-col transition-transform duration-300 ease-in-out border-r border-slate-800/80 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Logo */}
        <div className="p-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-black text-base shadow-lg shadow-emerald-600/20">
              L
            </div>
            <div>
              <span className="text-white font-extrabold text-sm tracking-tight block leading-none">
                Lider<span className="text-emerald-400">Analytics</span>
              </span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 block">
                Executive Suite
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1">
          {LIDERSHOP_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/25'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white font-semibold'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>

                {item.hasSubmenu && (
                  <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-600'}`} />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Telegram Community Card */}
        <div className="p-4 m-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Hamjamiyat
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <p className="text-xs text-slate-300 font-medium leading-snug">
            Adminlar va hamkorlar uchun rasmiy Telegram kanal
          </p>
          <a
            href="https://t.me/"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-center space-x-1.5 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <span>Qo'shilish</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
    </>
  );
}
