import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { extractAuthErrorMessage } from '../../services/authService';
import { DEFAULT_REGION_OPTIONS, usersService } from '../../services/usersService';
import {
  ShieldCheck,
  Lock,
  User,
  AlertCircle,
  Loader2,
  ArrowLeft,
  UserPlus,
  LogIn,
  Phone,
  CheckCircle2,
  Megaphone,
  Headphones,
  Truck,
} from 'lucide-react';

const ROLE_OPTIONS = [
  {
    value: 'affiliate',
    label: 'Targetolog / Reklamachi',
    desc: 'Oqim yaratish va sotuvlardan komissiya ishlash',
    icon: Megaphone,
  },
  {
    value: 'operator',
    label: 'Operator',
    desc: "Yangi buyurtmalarga qo'ng'iroq qilish va tasdiqlash",
    icon: Headphones,
  },
  {
    value: 'courier',
    label: 'Kuryer',
    desc: 'Tayyor buyurtmalarni mijozlarga yetkazib berish',
    icon: Truck,
  },
];

export default function AdminLogin({ onGoToStore, initialMode = 'login' }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'

  // Login states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registrationNotice, setRegistrationNotice] = useState('');

  // Register states
  const [regUsername, setRegUsername] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regPhone, setRegPhone] = useState('+998');
  const [regRegion, setRegRegion] = useState(DEFAULT_REGION_OPTIONS[0].value);
  const [regionOptions, setRegionOptions] = useState(DEFAULT_REGION_OPTIONS);
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('affiliate');

  useEffect(() => {
    if (mode === 'register') {
      usersService.getRegionChoices().then((opts) => {
        const list = Array.isArray(opts) && opts.length > 0 ? opts : DEFAULT_REGION_OPTIONS;
        setRegionOptions(list);
        setRegRegion((prev) =>
          list.some((o) => o.value === prev) ? prev : list[0]?.value || 'tashkent_sh'
        );
      });
    }
  }, [mode]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/register')) {
      setMode('register');
    } else if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegistrationNotice('');

    if (!username.trim() || !password) {
      setError('Login va parolni kiriting');
      return;
    }

    setLoading(true);
    try {
      await login(username.trim(), password, { redirectByRole: true });
    } catch (err) {
      console.error(err);
      const msg = err.customMessage || extractAuthErrorMessage(err, username);
      if (err.isPendingApproval || String(msg).toLowerCase().includes('tasdiqlanmagan')) {
        setRegistrationNotice(msg);
        setError('');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegistrationNotice('');

    if (!regUsername.trim() || !regPassword) {
      setError("Foydalanuvchi nomi va parolni to'ldiring");
      return;
    }

    setLoading(true);
    try {
      await register({
        username: regUsername.trim(),
        first_name: regFirstName.trim(),
        last_name: regLastName.trim(),
        phone_number: regPhone.trim(),
        region: regRegion.trim(),
        password: regPassword,
        role: regRole,
      });

      // Foydalanuvchini darhol tizimga kiritmasdan, xabar chiqarib Login sahifasiga yo'naltiramiz
      const successMsg =
        "Ro'yxatdan o'tish so'rovingiz adminga yuborildi. Admin tasdiqlagandan so'ng login qilishingiz mumkin!";
      setRegistrationNotice(successMsg);
      setUsername(regUsername.trim());
      setPassword('');
      setRegUsername('');
      setRegFirstName('');
      setRegLastName('');
      setRegPassword('');
      setMode('login');

      if (typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/register')) {
        window.history.pushState({}, '', '/login');
      }
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const msg =
          data.detail ||
          data.username?.[0] ||
          data.password?.[0] ||
          data.region?.[0] ||
          data.role?.[0] ||
          data.non_field_errors?.[0] ||
          JSON.stringify(data);
        setError(msg);
      } else {
        setError(err.message || "Ro'yxatdan o'tishda xatolik yuz berdi");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg bg-slate-900/95 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 text-slate-300">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-600/25">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Lider<span className="text-emerald-400">CRM</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {mode === 'login'
                ? 'Yagona avtorizatsiya va rollar bo\'yicha kirish tizimi'
                : "Yangi hamkor yoki xodim sifatida ro'yxatdan o'tish"}
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs: Kirish | Ro'yxatdan o'tish */}
        <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Kirish (Login)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setRegistrationNotice('');
            }}
            className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              mode === 'register'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Ro'yxatdan o'tish</span>
          </button>
        </div>

        {/* Registration Pending Alert Banner */}
        {registrationNotice && (
          <div className="p-4 bg-emerald-500/15 border border-emerald-500/40 rounded-2xl text-emerald-200 text-xs font-semibold flex items-start space-x-3 animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-extrabold text-emerald-300 text-sm">
                So'rovingiz qabul qilindi!
              </p>
              <p className="leading-relaxed">{registrationNotice}</p>
            </div>
          </div>
        )}

        {/* Red Error Alert (401/403 Pending/Rejected or Invalid Credentials) */}
        {error && (
          <div
            role="alert"
            className="p-4 bg-red-500/15 border border-red-500/40 rounded-2xl text-red-200 text-xs font-bold flex items-start space-x-3 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">
                Login (Foydalanuvchi nomi)
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Login kiriting"
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">
                Parol
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center space-x-2 cursor-pointer"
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
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {/* Role Selection (Select + Radio Cards) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 block">
                Faoliyat rolingizni tanlang *
              </label>

              <select
                name="role"
                value={regRole}
                onChange={(e) => setRegRole(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold text-emerald-400 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
              >
                <option value="affiliate">Targetolog / Reklamachi (affiliate)</option>
                <option value="operator">Operator (operator)</option>
                <option value="courier">Kuryer (courier)</option>
              </select>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = regRole === opt.value;
                  return (
                    <label
                      key={opt.value}
                      onClick={() => setRegRole(opt.value)}
                      className={`flex flex-col justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-sm'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <input
                          type="radio"
                          name="role_radio"
                          value={opt.value}
                          checked={active}
                          onChange={() => setRegRole(opt.value)}
                          className="accent-emerald-500"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold leading-tight">{opt.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{opt.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Login (Username) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Masalan: sardor_target"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Hudud (Viloyat / Region) *
                </label>
                <select
                  name="region"
                  required
                  value={regRegion}
                  onChange={(e) => setRegRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-hidden focus:border-emerald-500 cursor-pointer"
                >
                  {regionOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Ism (First name)
                </label>
                <input
                  type="text"
                  value={regFirstName}
                  onChange={(e) => setRegFirstName(e.target.value)}
                  placeholder="Ism"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Familiya (Last name)
                </label>
                <input
                  type="text"
                  value={regLastName}
                  onChange={(e) => setRegLastName(e.target.value)}
                  placeholder="Familiya"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Telefon raqami
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+998901234567"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">
                  Parol *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Ro'yxatdan o'tish so'rovini yuborish</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 text-center border-t border-slate-800">
          <button
            type="button"
            onClick={onGoToStore}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mijozlar vitrinasiga qaytish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
