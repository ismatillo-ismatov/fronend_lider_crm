import React, { useState } from 'react';
import {
  Users,
  Headphones,
  BarChart2,
  Bike,
  Package,
  FileText,
  CornerUpLeft,
  Banknote,
  Wallet,
  Menu,
  Boxes,
  Activity,
  Info,
  ShieldAlert,
  Bookmark,
  Send,
  Search,
  X,
} from 'lucide-react';

export const ADMIN_MENU_ITEMS = [
  { id: 'users', label: 'Foydalanuvchilar', icon: Users },
  { id: 'operators', label: 'Operatorlar', icon: Headphones },
  { id: 'efficiency', label: 'Operatorlar samaradorligi', icon: BarChart2 },
  { id: 'couriers', label: 'Kuryerlar', icon: Bike },
  { id: 'courier_packages', label: 'Kuryer paketlari', icon: Package, badgeKey: 'courierPackagesCount' },
  { id: 'orders', label: 'Buyurtmalar', icon: FileText, badgeKey: 'ordersCount' },
  { id: 'returned_orders', label: 'Qaytib kelgan buyurtmalar', icon: CornerUpLeft, badgeKey: 'returnedCount' },
  { id: 'payment_admin', label: "Pul so'rovi (admin)", icon: Banknote },
  { id: 'payment_operator', label: "Pul so'rovi (operator)", icon: Wallet },
  { id: 'categories', label: 'Kategoriyalar', icon: Menu },
  { id: 'products', label: 'Mahsulotlar', icon: Boxes },
  { id: 'order_history', label: 'Buyurtmalar tarixi', icon: Activity },
  { id: 'contest', label: 'Konkurs', icon: Info },
  { id: 'blacklist', label: "Qora ro'yxat", icon: ShieldAlert },
  { id: 'seo', label: 'SEO', icon: Bookmark },
  { id: 'telegram_bot', label: 'Telegram Bot', icon: Send },
];

export default function AdminSidebar({
  activeMenu,
  setActiveMenu,
  isOpen,
  onClose,
  stats = {},
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = ADMIN_MENU_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-68 bg-slate-950 text-slate-400 flex flex-col transition-transform duration-300 ease-in-out border-r border-slate-800/80 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-black text-base shadow-lg shadow-emerald-600/20">
              L
            </div>
            <div>
              <h2 className="text-white font-extrabold text-sm tracking-tight leading-none">
                Lider<span className="text-emerald-400">CRM</span>
              </h2>
              <div className="flex items-center space-x-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Boshqaruv Markazi
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search input */}
        <div className="p-3.5 border-b border-slate-800/80">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Bo'lim qidirish..."
              className="w-full bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 text-xs font-medium px-3.5 py-2.5 pr-8 rounded-xl focus:outline-hidden focus:border-emerald-500/60 focus:text-white transition-colors"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Section title */}
        <div className="px-5 pt-4 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
          Modullar Ro'yxati
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            const badge = item.badgeKey ? stats[item.badgeKey] : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-600/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white font-medium'
                }`}
              >
                <div className="flex items-center space-x-3 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {badge !== null && badge !== undefined && badge > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white text-emerald-700'
                        : item.id === 'returned_orders'
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 text-[11px] text-slate-500 border-t border-slate-800/80 flex items-center justify-between bg-slate-950">
          <span className="font-semibold">LiderMarket PRO</span>
          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-emerald-400 font-bold text-[10px]">
            v2.4
          </span>
        </div>
      </aside>
    </>
  );
}
