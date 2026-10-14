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
  ShoppingCart,
  ChevronRight,
  ArrowRight,
  X,
} from 'lucide-react';

export const LIDERSHOP_MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'offers', label: 'Offerlar', icon: Monitor },
  { id: 'streams', label: 'Oqimlar', icon: Share2 },
  { id: 'payment', label: "To'lov", icon: Gem },
  { id: 'balance_history', label: 'Balans tarixi', icon: ClipboardList },
  { id: 'new_orders', label: 'Buyurtmalarni kiritish', icon: Inbox },
  { id: 'statistics', label: 'Statistika', icon: Layers, hasSubmenu: true },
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
      {/* Mobile overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#0d141f] text-[#8e9aa8] flex flex-col transition-transform duration-300 ease-in-out border-r border-[#1a2332] select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Logo */}
        <div className="p-5 flex items-center justify-between border-b border-[#16202e]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm">
              <ShoppingCart className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-white font-extrabold text-base tracking-wider block">
                LIDERSHOP.UZ
              </span>
              <span className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">
                Admin Panel
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden text-[#8e9aa8] hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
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
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#1b44c8] text-white shadow-lg shadow-blue-600/30 font-bold'
                    : 'text-[#8e9aa8] hover:bg-[#16202e] hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#6b798d]'}`} />
                  <span>{item.label}</span>
                </div>

                {item.hasSubmenu && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#6b798d]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Telegram banner at bottom matching screenshot */}
        <div className="p-4 m-3 rounded-2xl bg-[#141d2b] border border-[#1d293d] space-y-2.5">
          <p className="text-[11px] text-[#8e9aa8] leading-tight">
            Adminlar uchun telegram guruh
          </p>
          <a
            href="https://t.me/"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-center space-x-1.5 py-2.5 px-3 bg-[#f26522] hover:bg-[#e05514] text-white text-xs font-bold rounded-xl transition shadow-md shadow-orange-500/20 cursor-pointer"
          >
            <span>guruhga qo'shilish</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
    </>
  );
}
