import React from 'react';
import { Menu, Search, User, LogOut, Store, LayoutGrid } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../services/authService';

export default function LiderShopHeader({
  onToggleSidebar,
  title = 'Dashboard',
  onGoToStore,
  onGoToAdmin,
}) {
  const { user, logout } = useAuth();
  const userRole = normalizeRole(user?.role, user?.username);
  const isAdmin = userRole === 'admin';

  return (
    <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl text-white border-b border-slate-800/80 px-4 sm:px-6 py-4">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Hamburger & Title */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 transition cursor-pointer lg:hidden"
            title="Menyuni ochish/yopish"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block">
              Executive Analytics
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white m-0">
              {title}
            </h1>
          </div>
        </div>

        {/* Right: Quick navigation & User */}
        <div className="flex items-center space-x-3">
          <div className="relative hidden md:block w-60">
            <input
              type="text"
              placeholder="Tezkor qidiruv..."
              className="w-full bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 px-3.5 py-2 pr-9 rounded-xl focus:outline-hidden focus:border-emerald-500/60 transition"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5 pointer-events-none" />
          </div>

          {isAdmin && onGoToAdmin && (
            <button
              type="button"
              onClick={onGoToAdmin}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold rounded-xl border border-slate-800 transition cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-amber-400" />
              <span>Superadmin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoToStore}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md shadow-emerald-600/20"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Vitrina</span>
          </button>

          <div className="flex items-center space-x-2 pl-1">
            <div
              title={`Foydalanuvchi: ${user?.username || 'Admin'}`}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center space-x-2 text-white font-bold text-xs"
            >
              <User className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{user?.username || 'Admin'}</span>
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
