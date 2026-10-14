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
  ShoppingCart,
  CheckCircle,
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
      {/* Mobile overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#222d32] text-[#b8c7ce] flex flex-col transition-transform duration-300 ease-in-out border-r border-[#1a2226] select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand / Profile Header */}
        <div className="p-4 bg-[#1a2226] flex items-center space-x-3 border-b border-[#222d32]">
          {/* Circular Logo */}
          <div className="w-11 h-11 rounded-full bg-[#dbeafe] flex flex-col items-center justify-center text-[#1e40af] shrink-0 shadow-md p-1 border-2 border-white/20">
            <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
            <span className="text-[7px] font-black tracking-tighter leading-none mt-0.5">
              LIDERSHOP.UZ
            </span>
          </div>

          {/* Admin Title & Status */}
          <div className="overflow-hidden">
            <h2 className="text-white font-bold text-sm leading-tight truncate">
              LiderShopAdmin
            </h2>
            <div className="flex items-center space-x-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-[#00a65a] animate-pulse" />
              <span className="text-xs text-[#8aa4af]">Online</span>
            </div>
          </div>
        </div>

        {/* Search input */}
        <div className="p-3 border-b border-[#1a2226]">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Qidirish..."
              className="w-full bg-[#374850] text-[#b8c7ce] placeholder-[#8aa4af] text-xs px-3 py-2 pr-8 rounded-md focus:outline-hidden focus:bg-[#3f525c] focus:text-white transition-colors"
            />
            <Search className="w-3.5 h-3.5 text-[#8aa4af] absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Main Navigation Header */}
        <div className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#4b646f] bg-[#1a2226]">
          MAIN NAVIGATION
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-slate-700">
          <ul className="space-y-0.5">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              const badge = item.badgeKey ? stats[item.badgeKey] : null;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMenu(item.id);
                      if (onClose) onClose();
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-normal transition-all cursor-pointer text-left ${
                      isActive
                        ? 'bg-[#1d2931] text-white font-semibold border-l-4 border-[#00a65a]'
                        : 'hover:bg-[#1e282c] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-[#8aa4af]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {badge !== null && badge !== undefined && badge > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          item.id === 'returned_orders'
                            ? 'bg-red-500 text-white'
                            : 'bg-emerald-500 text-white'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer info in sidebar */}
        <div className="p-3 text-[11px] text-[#4b646f] border-t border-[#1a2226] text-center bg-[#1a2226]">
          <span>LiderShop CRM v1.0</span>
        </div>
      </aside>
    </>
  );
}
