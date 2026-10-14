import React from 'react';
import { Menu, LogOut, User, ExternalLink, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminTopNavbar({
  onToggleSidebar,
  activeTitle = 'Boshqaruv Paneli',
  onGoToStore,
  finances,
}) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-[#222d32] text-white border-b border-[#1a2226] shadow-sm">
      <div className="px-4 py-3 flex items-center justify-between">
        {/* Left: Sidebar toggle & Title */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-md hover:bg-[#1e282c] text-[#b8c7ce] hover:text-white transition cursor-pointer"
            title="Menyuni ochish/yopish"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-2">
            <span className="text-white font-bold text-sm tracking-wide">
              {activeTitle}
            </span>
          </div>
        </div>

        {/* Right: Actions, Finances & User Info */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Live balances from dashboard endpoint */}
          {finances && (
            <div className="hidden md:flex items-center space-x-2">
              <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-[#1a2226] border border-[#374850] rounded-md text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-slate-400">Asosiy:</span>
                <span className="font-bold text-emerald-400">
                  {Number(finances.main_balances ?? 0).toLocaleString()} $
                </span>
              </div>
              <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-[#1a2226] border border-[#374850] rounded-md text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="text-slate-400">Hold:</span>
                <span className="font-bold text-amber-400">
                  {Number(finances.hold_balance ?? 0).toLocaleString()} $
                </span>
              </div>
            </div>
          )}

          {/* View storefront link */}
          <button
            type="button"
            onClick={onGoToStore}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 bg-[#374850] hover:bg-[#445862] text-[#b8c7ce] hover:text-white text-xs font-medium rounded-md transition cursor-pointer"
            title="Mijozlar vitrinasiga o'tish"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Do'konga o'tish</span>
          </button>

          {/* User profile */}
          <div className="flex items-center space-x-2 bg-[#1a2226] px-3 py-1.5 rounded-md border border-[#374850]">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-semibold text-white">
              {user?.username || 'Admin'}
            </span>
          </div>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            className="flex items-center space-x-1 px-2.5 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-md transition cursor-pointer"
            title="Tizimdan chiqish"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Chiqish</span>
          </button>
        </div>
      </div>
    </header>
  );
}
