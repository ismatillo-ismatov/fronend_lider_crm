import React from 'react';
import { Menu, Search, User, LogOut, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LiderShopHeader({
  onToggleSidebar,
  title = 'Dashboard',
  onGoToStore,
}) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-[#0d141f] text-white border-b border-[#1a2332] px-4 sm:px-6 py-3.5">
      <div className="flex items-center justify-between">
        {/* Left: Hamburger & Title */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-[#8e9aa8] hover:text-white hover:bg-[#16202e] transition cursor-pointer"
            title="Menyuni ochish/yopish"
          >
            <Menu className="w-5 h-5" />
          </button>

          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white m-0">
            {title}
          </h1>
        </div>

        {/* Right: Search, Go to store & Avatar */}
        <div className="flex items-center space-x-3">
          {/* Search bar */}
          <div className="relative hidden sm:block w-64">
            <input
              type="text"
              placeholder="Qidirish..."
              className="w-full bg-[#141d2b] border border-[#223044] text-xs text-white placeholder-[#5e6e82] px-3.5 py-2 pr-9 rounded-xl focus:outline-hidden focus:border-blue-500 transition"
            />
            <Search className="w-4 h-4 text-[#5e6e82] absolute right-3 top-2.5 pointer-events-none" />
          </div>

          {/* Go to storefront button */}
          <button
            type="button"
            onClick={onGoToStore}
            className="hidden md:inline-flex items-center space-x-1.5 px-3 py-2 bg-[#16202e] hover:bg-[#202d40] text-[#8e9aa8] hover:text-white text-xs font-semibold rounded-xl border border-[#223044] transition cursor-pointer"
            title="Mijozlar do'koniga o'tish"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Do'konga o'tish</span>
          </button>

          {/* User Avatar & Logout */}
          <div className="flex items-center space-x-2">
            <div
              title={`Foydalanuvchi: ${user?.username || 'Admin'}`}
              className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 border border-white/20 flex items-center justify-center text-white font-bold text-xs shadow-md"
            >
              <User className="w-4 h-4" />
            </div>

            <button
              onClick={logout}
              title="Chiqish"
              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
