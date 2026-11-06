import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../services/authService';
import { ordersService } from '../../services/ordersService';
import OrderStatusModal from '../crm/OrderStatusModal';
import OrderHistoryModal from '../crm/OrderHistoryModal';
import { STATUS_CONFIG } from '../../utils/orderStatusConfig';
import AdminLogin from './AdminLogin';
import AffiliatePaymentSection from './sections/AffiliatePaymentSection';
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
} from 'lucide-react';

export default function OperatorCourierLayout({ onGoToStore, onGoToAdmin, onGoToDashboard }) {
  const { isAuthenticated, user, logout } = useAuth();
  const userRole = normalizeRole(user?.role, user?.username) || 'operator';
  const isAdmin = userRole === 'admin';
  const isCourierPath =
    typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/courier');
  const [workspaceMode, setWorkspaceMode] = useState(
    userRole === 'courier' || (isAdmin && isCourierPath) ? 'courier' : 'operator'
  ); // 'operator' | 'courier' | 'payments'
  const [activeStatus, setActiveStatus] = useState(
    userRole === 'courier' || (isAdmin && isCourierPath) ? 'ready' : 'new'
  );
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (userRole === 'courier') {
      setWorkspaceMode('courier');
      setActiveStatus('ready');
    } else if (userRole === 'operator') {
      setWorkspaceMode('operator');
      setActiveStatus('new');
    }
  }, [userRole]);

  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState(null);

  const fetchQueue = async (silent = false) => {
    if (!isAuthenticated) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await ordersService.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError('Buyurtmalar navbatini yuklashda xatolik yuz berdi.');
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
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_sync_signal' || e.key === 'lider_crm_order_overrides') {
        fetchQueue(true);
      }
    };
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('storage', handleStorage);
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

  const quickChangeStatus = async (orderId, newStatus) => {
    try {
      setOrders((prev) =>
        prev.map((o) =>
          String(o.pk || o.id) === String(orderId) ? { ...o, status: newStatus } : o
        )
      );
      await ordersService.updateOrder(orderId, { status: newStatus });
      fetchQueue(true);
    } catch (err) {
      console.error(err);
      alert("Holatni o'zgartirishda xatolik yuz berdi.");
    }
  };

  const courierAllowedStatuses = new Set([
    'ready',
    'delivering',
    'delivered',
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
        return workspaceOrders.filter(
          (o) => normalizeStatus(o.status) !== 'delivered' && normalizeStatus(o.status) !== 'returned'
        ).length;
      }
      return workspaceOrders.length;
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

  const displayedOrders = workspaceOrders.filter((order) => {
    const st = normalizeStatus(order.status);
    if (activeStatus === 'all') {
      if (workspaceMode === 'courier') {
        return st !== 'delivered' && st !== 'returned';
      }
      return true;
    }
    if (st !== normalizeStatus(activeStatus)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchName = order.customer_name?.toLowerCase().includes(q);
      const matchPhone = order.customer_phone?.toLowerCase().includes(q);
      const matchId = String(order.pk || order.id || '').includes(q);
      if (!matchName && !matchPhone && !matchId) return false;
    }
    return true;
  }).filter((order) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    const matchName = order.customer_name?.toLowerCase().includes(q);
    const matchPhone = order.customer_phone?.toLowerCase().includes(q);
    const matchId = String(order.pk || order.id || '').includes(q);
    return matchName || matchPhone || matchId;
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
              <span>To'lov (Pul yechish)</span>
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
          <AffiliatePaymentSection showForm={true} />
        ) : (
          <>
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
                        {(order.stream_name || order.stream || order.affiliate_username) && (
                          <span className="block text-[10px] text-purple-700 font-bold mt-0.5">
                            Oqim: {order.stream_name || order.affiliate_username || `#${order.stream}`}
                            {' • '}
                            Ulush: $
                            {Number(
                              parseFloat(order.edvirtiser_share) ||
                                Math.round((parseFloat(order.price) || 0) * 0.15)
                            ).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Summa</span>
                        <span className="font-black text-slate-900 text-sm">${Number(order.price).toLocaleString()}</span>
                      </div>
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
                        <span>Barcha statuslar</span>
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
    </div>
  );
}
