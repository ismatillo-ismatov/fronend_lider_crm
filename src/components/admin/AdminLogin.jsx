import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShoppingCart, Lock, User, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';

export default function AdminLogin({ onGoToStore }) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Login va parolni kiriting');
      return;
    }

    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setError('Login yoki parol xato!');
      } else {
        setError(err.response?.data?.detail || 'Serverga ulanishda xatolik yuz berdi');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1a2226] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#222d32] border border-[#2c3b41] rounded-2xl shadow-2xl p-8 space-y-6 text-[#b8c7ce]">
        {/* Logo & Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-[#dbeafe] flex flex-col items-center justify-center text-[#1e40af] mx-auto shadow-lg border-2 border-white/20">
            <ShoppingCart className="w-7 h-7 stroke-[2.5]" />
            <span className="text-[8px] font-black tracking-tighter leading-none mt-0.5">
              LIDERSHOP.UZ
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-wide">
              LiderShopAdmin
            </h1>
            <p className="text-xs text-[#8aa4af] mt-1">
              Boshqaruv paneliga xavfsiz kirish (JWT)
            </p>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 bg-red-900/40 border border-red-700/60 rounded-xl text-red-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8aa4af] uppercase tracking-wider">
              Login (Foydalanuvchi nomi)
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3 text-[#8aa4af]" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Login"
                className="w-full pl-10 pr-3 py-2.5 bg-[#374850] border border-[#485d68] rounded-xl text-sm text-white placeholder-[#8aa4af] focus:outline-hidden focus:border-[#00a65a] focus:ring-2 focus:ring-[#00a65a]/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8aa4af] uppercase tracking-wider">
              Parol
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-[#8aa4af]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 bg-[#374850] border border-[#485d68] rounded-xl text-sm text-white placeholder-[#8aa4af] focus:outline-hidden focus:border-[#00a65a] focus:ring-2 focus:ring-[#00a65a]/20"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#00a65a] hover:bg-[#008d4c] disabled:bg-[#00a65a]/50 text-white font-bold text-sm rounded-xl shadow-lg transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Tekshirilmoqda...</span>
                </>
              ) : (
                <span>Tizimga Kirish</span>
              )}
            </button>
          </div>
        </form>

        {/* Back to store */}
        <div className="pt-2 text-center border-t border-[#2c3b41]">
          <button
            type="button"
            onClick={onGoToStore}
            className="inline-flex items-center space-x-1.5 text-xs text-[#8aa4af] hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mijozlar do'koniga qaytish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
