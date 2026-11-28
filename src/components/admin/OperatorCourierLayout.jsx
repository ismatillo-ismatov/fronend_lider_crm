import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../services/authService';
import {
  computeCourierBalances,
  computeOperatorBalances,
  getOrderCourierReward,
  getOrderOperatorReward,
  ordersService,
} from '../../services/ordersService';
import { paymentsService } from '../../services/paymentsService';
import { decodeJwtPayload } from '../../utils/authStorage';
import OrderStatusModal from '../crm/OrderStatusModal';
import OrderHistoryModal from '../crm/OrderHistoryModal';
import OrderReceiptModal, { getOrderFullAddress } from '../crm/OrderReceiptModal';
import { QRCodeSVG } from 'qrcode.react';
import { STATUS_CONFIG } from '../../utils/orderStatusConfig';
import AdminLogin from './AdminLogin';
import CourierPaymentSection from './sections/CourierPaymentSection';
import {
  Headphones,
  Truck,
  Phone,
  User,
  Clock,
  CheckCircle2,
  RefreshCw,
  Search,
  Store,
  LogOut,
  Edit,
  History,
  Package,
  Loader2,
  AlertCircle,
  LayoutGrid,
  BarChart3,
  CreditCard,
  Wallet,
  Printer,
  QrCode,
  MapPin,
  MessageSquare,
} from 'lucide-react';

export default function OperatorCourierLayout({ onGoToStore, onGoToAdmin, onGoToDashboard }) {
  const { isAuthenticated, user, logout } = useAuth();
  const userRole = normalizeRole(user?.role, user?.username) || 'operator';
  const isAdmin = userRole === 'admin';
  const isCourierPath =
    typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/courier');
  const isCourierContext = userRole === 'courier' || (isAdmin && isCourierPath);
  const [workspaceMode, setWorkspaceMode] = useState(
    isCourierContext ? 'courier' : 'operator'
  ); // 'operator' | 'courier' | 'payments'
  const [activeWorkerRole, setActiveWorkerRole] = useState(
    isCourierContext ? 'courier' : 'operator'
  );
  const [activeStatus, setActiveStatus] = useState(
    isCourierContext ? 'ready' : 'new'
  );
  const [orders, setOrders] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (userRole === 'courier') {
      setWorkspaceMode('courier');
      setActiveWorkerRole('courier');
      setActiveStatus('ready');
    } else if (userRole === 'operator') {
      setWorkspaceMode('operator');
      setActiveWorkerRole('operator');
      setActiveStatus('new');
    }
  }, [userRole]);

  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState(null);
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState(null);

  const fetchQueue = async (silent = false) => {
    if (!isAuthenticated) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [data, reqData] = await Promise.all([
        ordersService.getOrders(),
        paymentsService.getPaymentRequests().catch(() => []),
      ]);
      setOrders(Array.isArray(data) ? data : []);
      setPaymentRequests(Array.isArray(reqData) ? reqData : reqData?.results || []);
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      const msg =
        data?.detail ||
        data?.error ||
        (typeof data === 'string' ? data : null) ||
        err.message ||
        'Buyurtmalar navbatini yuklashda xatolik yuz berdi.';
      setError(msg);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchQueue();
    }
  }, [isAuthenticated, user?.username]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const handleSync = () => fetchQueue(true);
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('payments:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('payments:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  const normalizeStatus = (st) => {
    const s = String(st || '').trim().toLowerCase();
    if (s === 'callback') return 'calback';
    return s;
  };

  const jwtClaims = user?.token ? decodeJwtPayload(user.token) : null;
  const currentUserId = user?.id ?? jwtClaims?.user_id ?? null;

  const quickChangeStatus = async (orderId, newStatus) => {
    setError(null);
    try {
      const payload = { status: newStatus };
      if (userRole === 'courier' && currentUserId) {
        payload.courier = Number(currentUserId);
      }
      if (userRole === 'operator' && currentUserId) {
        payload.operator = Number(currentUserId);
      }
      await ordersService.updateOrder(orderId, payload);
      await fetchQueue(true);
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      const msg =
        data?.detail ||
        data?.error ||
        (typeof data === 'string' ? data : null) ||
        err.message ||
        "Holatni o'zgartirishda xatolik yuz berdi.";
      setError(msg);
    }
  };

  const courierAllowedStatuses = new Set([
    'ready',
    'delivering',
    'delivered',
    'archived',
    'later',
    'returned',
  ]);

  const workspaceOrders =
    workspaceMode === 'courier'
      ? orders.filter((o) => courierAllowedStatuses.has(normalizeStatus(o.status)))
      : orders;

  const countForTab = (tabId) => {
    if (tabId === 'all') {
      if (workspaceMode === 'courier') {
        // Kuryer "Barchasi (Aktiv)" tabida faqat topshirilishi kerak bo'lgan aktiv buyurtmalarni ko'radi
        return workspaceOrders.filter((o) => {
          const st = normalizeStatus(o.status);
          return st !== 'delivered' && st !== 'archived' && st !== 'returned';
        }).length;
      }
      return workspaceOrders.length;
    }
    if (workspaceMode === 'courier' && tabId === 'delivered') {
      return workspaceOrders.filter((o) => {
        const st = normalizeStatus(o.status);
        return st === 'delivered' || st === 'archived';
      }).length;
    }
    return workspaceOrders.filter(
      (o) => normalizeStatus(o.status) === normalizeStatus(tabId)
    ).length;
  };

  const operatorTabs = [
    { id: 'all', label: 'Barchasi' },
    { id: 'new', label: 'Yangi (Navbat)' },
    { id: 'accepted', label: 'Qabul qilingan' },
    { id: 'ready', label: 'Dostafkaga tayyor' },
    { id: 'later', label: 'Keyin oladi' },
    { id: 'hold', label: 'Hold' },
    { id: 'calback', label: 'Qayta aloqa' },
    { id: 'canceled', label: 'Bekor qilingan' },
  ];

  const courierTabs = [
    { id: 'all', label: 'Aktiv paketlar' },
    { id: 'ready', label: 'Olishga tayyor' },
    { id: 'delivering', label: "Yo'lda (Yetkazilmoqda)" },
    { id: 'later', label: 'Keyin oladi' },
    { id: 'delivered', label: 'Topshirilgan' },
    { id: 'returned', label: 'Qaytib kelgan' },
  ];

  const operatorQuickButtons = [
    {
      status: 'ready',
      label: 'Dostafkaga tayyor',
      className:
        'py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer',
    },
    {
      status: 'calback',
      label: 'Qayta aloqa',
      className:
        'py-2 px-3 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 font-bold text-xs rounded-xl border border-cyan-200 transition cursor-pointer',
    },
    {
      status: 'hold',
      label: 'Hold',
      className:
        'py-2 px-3 bg-orange-50 hover:bg-orange-100 text-orange-800 font-bold text-xs rounded-xl border border-orange-200 transition cursor-pointer',
    },
    {
      status: 'canceled',
      label: 'Bekor qilish',
      className:
        'py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition cursor-pointer',
    },
  ];

  const courierQuickButtons = [
    {
      status: 'delivering',
      label: "Yo'lga chiqdim",
      className:
        'py-2 px-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition cursor-pointer',
    },
    {
      status: 'delivered',
      label: 'Topshirdim',
      className:
        'py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer',
    },
    {
      status: 'later',
      label: 'Keyin oladi',
      className:
        'py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs rounded-xl border border-indigo-200 transition cursor-pointer',
    },
    {
      status: 'returned',
      label: 'Qaytarildi',
      className:
        'py-2 px-3 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl border border-red-200 transition cursor-pointer',
    },
  ];

  const currentTabs = workspaceMode === 'operator' ? operatorTabs : courierTabs;

  const effectiveWorkerRole =
    userRole === 'courier'
      ? 'courier'
      : userRole === 'operator'
      ? 'operator'
      : activeWorkerRole;

  const courierBalances = computeCourierBalances(orders, paymentRequests, user);
  const operatorBalances = computeOperatorBalances(orders, paymentRequests, user);
  const activeBalances =
    workspaceMode === 'courier' || effectiveWorkerRole === 'courier'
      ? courierBalances
      : operatorBalances;

  const displayedOrders = workspaceOrders.filter((order) => {
    const st = normalizeStatus(order.status);
    if (activeStatus === 'all') {
      if (workspaceMode === 'courier') {
        return st !== 'delivered' && st !== 'archived' && st !== 'returned';
      }
      return true;
    }
    if (workspaceMode === 'courier' && activeStatus === 'delivered') {
      if (st !== 'delivered' && st !== 'archived') {
        return false;
      }
    } else if (st !== normalizeStatus(activeStatus)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchName = order.customer_name?.toLowerCase().includes(q);
      const matchPhone = order.customer_phone?.toLowerCase().includes(q);
      const matchId = String(order.pk || order.id || '').includes(q);
      const matchQr = String(order.qr_code || '').toLowerCase().includes(q);
      const matchAddress = String(order.address || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchId && !matchQr && !matchAddress) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-black shadow-lg shadow-emerald-600/20">
              {workspaceMode === 'operator' ? <Headphones className="w-5 h-5" /> : <Truck className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block">
                LiderMarket • Ishchi Terminal
              </span>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white m-0">
                {workspaceMode === 'operator' ? 'Operator Call-Center Paneli' : 'Kuryer Yetkazib Berish Paneli'}
              </h1>
            </div>
          </div>

          {/* Mode Switcher (RBAC: Operator faqat Operator+To'lov; Kuryer faqat Kuryer+To'lov) */}
          <div className="flex items-center bg-slate-900 p-1 rounded-2xl border border-slate-800">
            {(isAdmin || userRole === 'operator') && (
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('operator');
                  setActiveWorkerRole('operator');
                  setActiveStatus('new');
                }}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  workspaceMode === 'operator'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>Operator</span>
              </button>
            )}
            {(isAdmin || userRole === 'courier') && (
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('courier');
                  setActiveWorkerRole('courier');
                  setActiveStatus('ready');
                }}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  workspaceMode === 'courier'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Kuryer</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setWorkspaceMode('payments')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                workspaceMode === 'payments'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pul so&apos;rovi / Balans</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {isAdmin && onGoToDashboard && (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="hidden md:inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-xl border border-slate-800 transition cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Reklamachi</span>
              </button>
            )}
            {isAdmin && onGoToAdmin && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="hidden md:inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-xl border border-slate-800 transition cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-amber-400" />
                <span>Superadmin</span>
              </button>
            )}
            {(isAdmin || userRole === 'operator') && (
              <button
                type="button"
                onClick={onGoToStore}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vitrina</span>
              </button>
            )}
            <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center space-x-1.5 text-xs font-bold">
              <User className="w-3.5 h-3.5 text-emerald-400" />
              <span>{user?.username}</span>
            </div>
            <button
              onClick={logout}
              className="p-2 text-red-400 hover:bg-red-500/10 rounded-xl transition cursor-pointer"
              title="Chiqish"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {workspaceMode === 'payments' ? (
          <CourierPaymentSection
            role={effectiveWorkerRole}
            showForm={true}
            initialOrders={orders}
            onDataUpdated={() => fetchQueue(true)}
          />
        ) : (
          <>
            {/* Operator & Courier Financial Balance Cards */}
            {(workspaceMode === 'courier' || workspaceMode === 'operator') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-5 rounded-3xl shadow-md flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest block">
                      Asosiy balans (Yechib olish mumkin)
                    </span>
                    <p className="text-2xl font-black">
                      {Number(activeBalances.availableBalance).toLocaleString()}{' '}
                      <span className="text-xs font-bold">so&apos;m</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setWorkspaceMode('payments')}
                      className="inline-flex items-center space-x-1 text-[11px] font-extrabold text-white bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-lg transition cursor-pointer mt-1"
                    >
                      <CreditCard className="w-3 h-3" />
                      <span>Moliya / Pul yechish →</span>
                    </button>
                  </div>
                  <div className="w-11 h-11 bg-white/15 rounded-2xl flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-md flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">
                      Jami topilgan (Yetkazilgan buyurtmalardan)
                    </span>
                    <p className="text-2xl font-black">
                      {Number(activeBalances.totalEarned).toLocaleString()}{' '}
                      <span className="text-xs font-bold text-slate-300">so&apos;m</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Yetkazilgan ({activeBalances.deliveredCount} ta delivered / archived)
                    </p>
                  </div>
                  <div className="w-11 h-11 bg-emerald-400/15 text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-400/20 shrink-0">
                    {workspaceMode === 'operator' ? (
                      <Headphones className="w-5 h-5" />
                    ) : (
                      <Truck className="w-5 h-5" />
                    )}
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Kutilayotgan to&apos;lovlar
                    </span>
                    <p className="text-2xl font-black text-amber-600">
                      {Number(activeBalances.pendingPayouts).toLocaleString()}{' '}
                      <span className="text-xs font-bold">so&apos;m</span>
                    </p>
                    <p className="text-[11px] text-slate-500">Kutilmoqda (pending) so&apos;rovlar</p>
                  </div>
                  <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center border border-amber-200 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      To&apos;lab berilgan
                    </span>
                    <p className="text-2xl font-black text-emerald-600">
                      {Number(activeBalances.paidAmount).toLocaleString()}{' '}
                      <span className="text-xs font-bold">so&apos;m</span>
                    </p>
                    <p className="text-[11px] text-slate-500">Tasdiqlangan (paid) to&apos;lovlar</p>
                  </div>
                  <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-200 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
              </div>
            )}

            {/* Status Filter Tabs & Search */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
              {currentTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveStatus(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    activeStatus === t.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label} ({countForTab(t.id)})
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchQueue()}
                  placeholder="Ism, telefon yoki ID..."
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => fetchQueue()}
                className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
                title="Yangilash"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Orders Cards Grid for Fast Action */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Buyurtmalar yuklanmoqda...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
            <p className="text-sm font-bold text-red-800">{error}</p>
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-base font-extrabold text-slate-800">Navbatda buyurtmalar yo'q</h4>
            <p className="text-xs text-slate-500">
              Tanlangan holat bo'yicha hozircha buyurtmalar topilmadi.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedOrders.map((order) => {
              const id = order.pk || order.id;
              const statusConf = STATUS_CONFIG[order.status] || {
                label: order.status,
                bg: 'bg-slate-100',
                text: 'text-slate-700',
                border: 'border-slate-200',
                dot: 'bg-slate-400',
              };
              const currentOrderStatus = normalizeStatus(order.status);
              const activeTabStatus = normalizeStatus(activeStatus);
              const isCompletedOrder =
                currentOrderStatus === 'delivered' || currentOrderStatus === 'archived';
              const baseButtons =
                workspaceMode === 'operator' ? operatorQuickButtons : courierQuickButtons;
              const visibleButtons = isCompletedOrder
                ? []
                : baseButtons.filter(
                    (btn) =>
                      normalizeStatus(btn.status) !== currentOrderStatus &&
                      (activeStatus === 'all' || normalizeStatus(btn.status) !== activeTabStatus)
                  );

              return (
                <div
                  key={id}
                  className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-xl transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                        #{id}
                      </span>
                      <span
                        className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dot}`} />
                        <span>{statusConf.label}</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
                        <User className="w-4 h-4 text-slate-400" />
                        <span>{order.customer_name}</span>
                      </h3>
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="inline-flex items-center space-x-1.5 text-emerald-600 hover:text-emerald-700 font-extrabold text-sm mt-1"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customer_phone}</span>
                      </a>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Mahsulot</span>
                        <span className="font-bold text-slate-800">
                          {order.product_name || `Tovar #${order.product || '—'}`}
                        </span>
                        {workspaceMode === 'courier' && (
                          <span className="block text-[10px] text-emerald-700 font-extrabold mt-0.5">
                            Kuryer ulushi: +{getOrderCourierReward(order).toLocaleString()} so&apos;m
                          </span>
                        )}
                        {workspaceMode === 'operator' && (
                          <span className="block text-[10px] text-emerald-700 font-extrabold mt-0.5">
                            Operator ulushi: +{getOrderOperatorReward(order).toLocaleString()} so&apos;m
                          </span>
                        )}
                        {(order.stream_name || order.stream || order.affiliate_username) && (
                          <span className="block text-[10px] text-purple-700 font-bold mt-0.5">
                            Oqim: {order.stream_name || order.affiliate_username || `#${order.stream}`}
                            {' • '}
                            Ulush:{' '}
                            {Number(
                              parseFloat(order.edvirtiser_share) ||
                                parseFloat(order.affiliate_reward) ||
                                0
                            ).toLocaleString()}{' '}
                            so&apos;m
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Summa</span>
                        <span className="font-black text-slate-900 text-sm">
                          {Number(order.price || 0).toLocaleString()} so&apos;m
                        </span>
                      </div>
                    </div>

                    {/* Manzil (Address) va Izoh (Comment) */}
                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-1.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start space-x-1.5 text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">
                              Manzil:
                            </span>
                            <span className="font-semibold text-slate-800">
                              {getOrderFullAddress(order) || 'Manzil kiritilmagan'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForStatus(order)}
                          className="text-[10px] font-bold text-emerald-600 hover:underline shrink-0 cursor-pointer"
                        >
                          Tahrirlash
                        </button>
                      </div>

                      {order.comment && (
                        <div className="flex items-start space-x-1.5 text-slate-600 pt-1 border-t border-slate-200/60">
                          <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">
                              Izoh:
                            </span>
                            <span className="font-medium text-slate-700">{order.comment}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Post Control QR Code & Print Receipt Box */}
                    <div className="p-2.5 rounded-2xl bg-slate-950 text-white flex items-center justify-between gap-2.5">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div
                          className="bg-white p-2 rounded-lg inline-block shrink-0"
                          style={{ backgroundColor: '#ffffff' }}
                        >
                          <QRCodeSVG
                            value={String(order.qr_code || `LIDER-${id}`)}
                            size={44}
                            level="M"
                            includeMargin={false}
                            bgColor="#ffffff"
                            fgColor="#000000"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-flex items-center space-x-1 text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                            <QrCode className="w-3 h-3" />
                            <span>Post Control QR</span>
                          </span>
                          <p className="font-mono text-xs font-black text-white truncate">
                            {order.qr_code || `LIDER-${id}`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedOrderForReceipt(order)}
                        className="inline-flex items-center space-x-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] rounded-xl transition cursor-pointer shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Chek / QR chop etish</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick One-Click Status Actions for Operator or Courier */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {isCompletedOrder ? (
                      <div className="py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-center space-x-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Mijozga topshirilgan</span>
                      </div>
                    ) : (
                      visibleButtons.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {visibleButtons.map((btn) => (
                            <button
                              key={btn.status}
                              type="button"
                              onClick={() => quickChangeStatus(id, btn.status)}
                              className={btn.className}
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      )
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForStatus(order)}
                        className="inline-flex items-center space-x-1 text-xs font-bold text-slate-600 hover:text-emerald-600 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Tahrirlash / Status</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForHistory(order)}
                        className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Tarix</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
      </main>

      {selectedOrderForStatus && (
        <OrderStatusModal
          order={selectedOrderForStatus}
          onClose={() => setSelectedOrderForStatus(null)}
          onUpdated={fetchQueue}
        />
      )}

      {selectedOrderForHistory && (
        <OrderHistoryModal
          order={selectedOrderForHistory}
          onClose={() => setSelectedOrderForHistory(null)}
        />
      )}

      {selectedOrderForReceipt && (
        <OrderReceiptModal
          order={selectedOrderForReceipt}
          onClose={() => setSelectedOrderForReceipt(null)}
          autoPrint={true}
        />
      )}
    </div>
  );
}
