import React from 'react';
import { ShoppingBag, ShoppingCart } from 'lucide-react';

export default function Header({ onLogoClick }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div
            className="flex items-center space-x-3 cursor-pointer"
            onClick={onLogoClick}
          >
            <div className="w-10 h-10 rounded-full bg-[#dbeafe] flex flex-col items-center justify-center text-[#1e40af] shadow-md border-2 border-white/40">
              <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
              <span className="text-[6.5px] font-black tracking-tighter leading-none mt-0.5">
                LIDERSHOP.UZ
              </span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-lg text-slate-900 tracking-tight">
                  LiderShop
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                  Onlayn Do'kon
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Sifatli va qulay tovarlar katalogi
              </p>
            </div>
          </div>

          {/* Right: Store info badge */}
          <div className="flex items-center space-x-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-slate-700">Vitrina Faol</span>
          </div>
        </div>
      </div>
    </header>
  );
}
