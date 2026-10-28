import React from 'react';
import {
  Sparkles,
  ShieldCheck,
  PhoneCall,
  LayoutGrid,
  BarChart3,
  Headphones,
  Truck,
  LogIn,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRouteForRole, normalizeRole } from '../../services/authService';

export default function Header({ onLogoClick, onNavigate }) {
  const { isAuthenticated, user, openLoginModal } = useAuth();
  const userRole = isAuthenticated
    ? normalizeRole(user?.role, user?.username) || 'operator'
    : null;
  const isAdmin = userRole === 'admin';

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-2xs">
      {/* Top thin announcement & RBAC-protected navigation bar */}
      <div className="bg-slate-950 text-slate-300 text-[11px] py-1.5 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1.5 font-medium text-emerald-400">
              <Sparkles className="w-3 h-3" />
              <span>LiderMarket — Rasmiy Xaridorlar Vitrinasi</span>
            </span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:flex items-center space-x-1 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>100% sifat kafolati va tezkor yetkazib berish</span>
            </span>
          </div>

          {isAuthenticated && (
            <div className="flex items-center space-x-3">
              {(isAdmin || userRole === 'operator') && (
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/operator')}
                  className="hover:text-white transition cursor-pointer flex items-center space-x-1 text-slate-300 font-semibold"
                >
                  <Headphones className="w-3 h-3 text-cyan-400" />
                  <span>Operator</span>
                </button>
              )}

              {(isAdmin || userRole === 'courier') && (
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/courier')}
                  className="hover:text-white transition cursor-pointer flex items-center space-x-1 text-slate-300 font-semibold"
                >
                  <Truck className="w-3 h-3 text-amber-400" />
                  <span>Kuryer</span>
                </button>
              )}

              {(isAdmin || userRole === 'affiliate') && (
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/targetolog')}
                  className="hover:text-white transition cursor-pointer flex items-center space-x-1 text-slate-300 font-semibold"
                >
                  <BarChart3 className="w-3 h-3 text-emerald-400" />
                  <span>Reklamachi</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/superadmin')}
                  className="hover:text-white transition cursor-pointer flex items-center space-x-1 text-slate-300 font-semibold"
                >
                  <LayoutGrid className="w-3 h-3 text-amber-400" />
                  <span>Superadmin</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand Logo */}
          <div
            className="flex items-center space-x-3.5 cursor-pointer group"
            onClick={onLogoClick}
          >
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-slate-900 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20 group-hover:scale-105 transition-transform">
              <span className="font-black text-lg tracking-tighter">L</span>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-amber-400 rounded-full border-2 border-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl text-slate-900 tracking-tight">
                  Lider<span className="text-emerald-600">Market</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 rounded-md border border-emerald-500/20">
                  CPA PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                Zamonaviy E-Commerce & CPA Ekotizimi
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center space-x-3">
            <div className="hidden md:flex items-center space-x-2.5 px-3.5 py-2 rounded-2xl bg-slate-100/80 border border-slate-200/70 text-xs">
              <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
              <div>
                <span className="text-[10px] text-slate-400 block leading-none">
                  Qo'llab-quvvatlash
                </span>
                <span className="font-bold text-slate-800">+998 (71) 200-00-00</span>
              </div>
            </div>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() =>
                  onNavigate && onNavigate(getRouteForRole(user?.role, user?.username))
                }
                className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-md shadow-slate-900/10 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span>{user?.username || 'Kabinet'}</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => openLoginModal('register')}
                  className="flex items-center space-x-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ro'yxatdan o'tish</span>
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('login')}
                  className="flex items-center space-x-1.5 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Kirish</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
