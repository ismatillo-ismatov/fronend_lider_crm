import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { extractAuthErrorMessage } from '../../services/authService';
import { DEFAULT_REGION_OPTIONS, usersService } from '../../services/usersService';
import {
  X,
  Lock,
  User,
  AlertCircle,
  Loader2,
  ShieldCheck,
  UserPlus,
  LogIn,
  Phone,
  CheckCircle2,
  Megaphone,
  Headphones,
  Truck,
} from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'affiliate', label: 'Targetolog / Reklamachi', icon: Megaphone },
  { value: 'operator', label: 'Operator', icon: Headphones },
  { value: 'courier', label: 'Kuryer', icon: Truck },
];

export default function LoginModal() {
  const {
    isLoginModalOpen,
    setIsLoginModalOpen,
    authModalTab,
    setAuthModalTab,
    login,
    register,
  } = useAuth();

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
    if (isLoginModalOpen && authModalTab === 'register') {
      usersService.getRegionChoices().then((opts) => {
        const list = Array.isArray(opts) && opts.length > 0 ? opts : DEFAULT_REGION_OPTIONS;
        setRegionOptions(list);
        setRegRegion((prev) =>
          list.some((o) => o.value === prev) ? prev : list[0]?.value || 'tashkent_sh'
        );
      });
    }
  }, [isLoginModalOpen, authModalTab]);

  if (!isLoginModalOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegistrationNotice('');

    if (!username.trim() || !password) {
      setError('Foydalanuvchi nomi va parolni kiriting');
      return;
    }

    setLoading(true);
    try {
      await login(username.trim(), password, { redirectByRole: true });
      setUsername('');
      setPassword('');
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

      const successMsg =
        "Ro'yxatdan o'tish so'rovingiz adminga yuborildi. Admin tasdiqlagandan so'ng login qilishingiz mumkin!";
      setRegistrationNotice(successMsg);
      setUsername(regUsername.trim());
      setPassword('');
      setRegUsername('');
      setRegFirstName('');
      setRegLastName('');
      setRegPassword('');
      setAuthModalTab('login');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-600/30">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">
                {authModalTab === 'login'
                  ? 'Tizimga Kirish (Login)'
                  : "Yangi Hisob Ro'yxatdan O'tkazish"}
              </h3>
              <p className="text-xs text-slate-400">
                LiderMarket CRM • Rolga qarab avtomatik yo'naltirish
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsLoginModalOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setAuthModalTab('login');
                setError('');
              }}
              className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                authModalTab === 'login'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Kirish (Login)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalTab('register');
                setError('');
                setRegistrationNotice('');
              }}
              className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                authModalTab === 'register'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Ro'yxatdan o'tish</span>
            </button>
          </div>

          {registrationNotice && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-semibold flex items-start space-x-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
              <div className="space-y-1">
                <p className="font-extrabold text-emerald-800">So'rovingiz adminga yuborildi!</p>
                <p>{registrationNotice}</p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start space-x-2.5 p-4 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-2xl"
            >
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {authModalTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Login (Username)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: admin"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Parol</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center space-x-2 py-3.5 px-4 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Tekshirilmoqda...</span>
                    </>
                  ) : (
                    <span>Tizimga kirish</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Rolingizni tanlang *
                </label>
                <select
                  name="role"
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
                >
                  <option value="affiliate">Targetolog / Reklamachi (affiliate)</option>
                  <option value="operator">Operator (operator)</option>
                  <option value="courier">Kuryer (courier)</option>
                </select>

                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = regRole === opt.value;
                    return (
                      <label
                        key={opt.value}
                        onClick={() => setRegRole(opt.value)}
                        className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer flex flex-col justify-between transition ${
                          active
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <Icon className="w-3.5 h-3.5 text-emerald-600" />
                          <input
                            type="radio"
                            name="modal_role_radio"
                            value={opt.value}
                            checked={active}
                            onChange={() => setRegRole(opt.value)}
                            className="accent-emerald-600"
                          />
                        </div>
                        <span className="text-[11px] leading-tight">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Login (Username) *</label>
                  <input
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Masalan: jamshid_target"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Hudud (Region) *</label>
                  <select
                    name="region"
                    required
                    value={regRegion}
                    onChange={(e) => setRegRegion(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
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
                  <label className="text-xs font-bold text-slate-700">Ism</label>
                  <input
                    type="text"
                    value={regFirstName}
                    onChange={(e) => setRegFirstName(e.target.value)}
                    placeholder="Ism"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Familiya</label>
                  <input
                    type="text"
                    value={regLastName}
                    onChange={(e) => setRegLastName(e.target.value)}
                    placeholder="Familiya"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Telefon raqami</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+998901234567"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Parol *</label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center space-x-2 py-3.5 px-4 bg-emerald-600 hover:bg-slate-900 disabled:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Ro'yxatdan o'tish</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
