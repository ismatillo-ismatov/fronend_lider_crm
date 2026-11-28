import React from 'react';
import { Menu, LogOut, User, Store, BarChart3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminTopNavbar({
  onToggleSidebar,
  activeTitle = 'Boshqaruv Paneli',
  onGoToStore,
  onGoToDashboard,
  finances,
}) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-2xs">
      <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between">
        {/* Left: Sidebar toggle & Title */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer lg:hidden"
            title="Menyuni ochish/yopish"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 block">
              CRM Boshqaruv
            </span>
            <h1 className="text-slate-900 font-extrabold text-base sm:text-lg tracking-tight leading-none m-0">
              {activeTitle}
            </h1>
          </div>
        </div>

        {/* Right: Actions, Finances & User Info */}
        <div className="flex items-center space-x-2.5">
          {finances && (
            <div className="hidden xl:flex items-center space-x-2">
              <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-xl text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-slate-600 font-medium">Asosiy:</span>
                <span className="font-extrabold text-emerald-700">
                  {Number(finances.main_balance ?? finances.main_balances ?? 0).toLocaleString()} so&apos;m
                </span>
              </div>
              <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200/80 rounded-xl text-xs">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-slate-600 font-medium">Hold:</span>
                <span className="font-extrabold text-amber-700">
                  {Number(finances.hold_balance ?? 0).toLocaleString()} so&apos;m
                </span>
              </div>
            </div>
          )}

          {onGoToDashboard && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Dashboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoToStore}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Vitrinaga o'tish</span>
          </button>

          <div className="flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {user?.username || 'Admin'}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
            title="Tizimdan chiqish"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
