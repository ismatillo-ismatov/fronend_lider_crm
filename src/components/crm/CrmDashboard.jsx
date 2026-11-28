import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getOrderAffiliateShare,
  ordersService,
  roundCurrency,
} from '../../services/ordersService';
import OrderStatusModal from './OrderStatusModal';
import OrderHistoryModal from './OrderHistoryModal';
import OrderReceiptModal, { getOrderFullAddress } from './OrderReceiptModal';
import GlobalAuditHistory from './GlobalAuditHistory';
import { STATUS_CONFIG, STATUS_OPTIONS } from '../../utils/orderStatusConfig';
import {
  Truck,
  Search,
  RefreshCw,
  Edit,
  History,
  Phone,
  User,
  LogIn,
  Loader2,
  AlertCircle,
  Package,
  Wallet,
  Banknote,
  Calendar,
  Printer,
  QrCode,
  MapPin,
  MessageSquare,
} from 'lucide-react';

export default function CrmDashboard({ initialTab = 'all' }) {
  const { isAuthenticated, user, setIsLoginModalOpen } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [activeStatusTab, setActiveStatusTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    if (initialTab) {
      setActiveStatusTab(initialTab);
    }
  }, [initialTab]);

  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState(null);
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);

  const fetchOrders = async (silent = false) => {
    if (!isAuthenticated) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [ordersData, dashStats] = await Promise.all([
        ordersService.getOrders({
          from_date: fromDate,
          to_date: toDate,
        }),
        ordersService
          .getDashboardStats({
            from_date: fromDate,
            to_date: toDate,
          })
          .catch(() => null),
      ]);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      if (dashStats) {
        setDashboardData(dashStats);
      }
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      if (err.response?.status === 401) {
        setError('Avtorizatsiya eskirgan. Qaytadan tizimga kiring.');
      } else {
        setError(
          data?.detail ||
            data?.error ||
            (typeof data === 'string' ? data : null) ||
            err.message ||
            'Buyurtmalarni yuklashda xatolik yuz berdi. Backend serverni tekshiring.'
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated, user?.username, fromDate, toDate]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const handleSync = () => fetchOrders(true);
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [isAuthenticated, fromDate, toDate]);

  if (!isAuthenticated) {
    return (
      <div className="py-16 max-w-xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto border border-emerald-200">
          <LogIn className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            CRM Tizimiga Xush Kelibsiz
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            Buyurtmalar ro'yxatini ko'rish, yangi buyurtmalar holatini o'zgartirish va kuryer biriktirish uchun xodim hisobiga kiring.
          </p>
        </div>
        <button
          onClick={() => setIsLoginModalOpen(true)}
          className="inline-flex items-center space-x-2 px-6 py-3.5 bg-emerald-600 hover:bg-slate-900 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 transition cursor-pointer"
        >
          <LogIn className="w-5 h-5" />
          <span>Tizimga Kirish</span>
        </button>
      </div>
    );
  }

  const normalizeStatus = (st) => {
    const s = String(st || '').trim().toLowerCase();
    if (s === 'callback') return 'calback';
    return s;
  };

  const handleQuickStatusUpdate = async (orderId, newStatus) => {
    setError(null);
    try {
      await ordersService.updateOrder(orderId, { status: newStatus });
      await fetchOrders(true);
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      setError(
        data?.detail ||
          data?.error ||
          (typeof data === 'string' ? data : null) ||
          err.message ||
          "Buyurtma holatini o'zgartirishda xatolik yuz berdi."
      );
    }
  };

  const countByStatus = (st) =>
    orders.filter((o) => normalizeStatus(o.status) === normalizeStatus(st)).length;

  const totalCount = orders.length;
  const newCount = countByStatus('new');
  const acceptedCount = countByStatus('accepted');
  const readyCount = countByStatus('ready');
  const deliveringCount = countByStatus('delivering');
  const deliveredCount = countByStatus('delivered');
  const laterCount = countByStatus('later');
  const holdCount = countByStatus('hold');
  const callbackCount = countByStatus('calback');
  const archivedCount = countByStatus('archived');
  const returnedCount = countByStatus('returned');
  const canceledCount = countByStatus('canceled');

  const holdActiveStatuses = new Set([
    'new',
    'accepted',
    'ready',
    'delivering',
    'later',
    'hold',
    'calback',
  ]);

  const deliveredOrders = orders.filter(
    (o) => normalizeStatus(o.status) === 'delivered' || normalizeStatus(o.status) === 'archived'
  );
  const holdActiveOrders = orders.filter((o) =>
    holdActiveStatuses.has(normalizeStatus(o.status))
  );

  const deliveredSum = roundCurrency(
    deliveredOrders.reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0)
  );
  const deliveredShareSum = roundCurrency(
    deliveredOrders.reduce((sum, o) => sum + getOrderAffiliateShare(o), 0)
  );
  const holdPriceSum = roundCurrency(
    holdActiveOrders.reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0)
  );
  const holdShareSum = roundCurrency(
    holdActiveOrders.reduce((sum, o) => sum + getOrderAffiliateShare(o), 0)
  );
  const allOrdersSum = roundCurrency(
    orders
      .filter((o) => {
        const st = normalizeStatus(o.status);
        return st !== 'canceled' && st !== 'returned';
      })
      .reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0)
  );

  const rawUserRole = String(user?.role || '').trim().toLowerCase();
  const isAffiliateContext =
    rawUserRole === 'affiliate' ||
    rawUserRole === 'affiliete' ||
    rawUserRole === 'targetolog' ||
    (typeof window !== 'undefined' &&
      (window.location.pathname.toLowerCase().startsWith('/targetolog') ||
        window.location.pathname.toLowerCase().startsWith('/affiliate')));

  const mainBalance = isAffiliateContext
    ? roundCurrency(
        dashboardData?.finances?.main_balance ??
          dashboardData?.finances?.main_balances ??
          deliveredShareSum
      )
    : deliveredSum;
  const holdBalance = isAffiliateContext
    ? roundCurrency(dashboardData?.finances?.hold_balance ?? holdShareSum)
    : holdPriceSum;
  const totalSum = deliveredSum;

  const filteredOrders = orders.filter((order) => {
    const matchesTab =
      activeStatusTab === 'all' ||
      normalizeStatus(order.status) === normalizeStatus(activeStatusTab);
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      order.customer_name?.toLowerCase().includes(query) ||
      order.customer_phone?.toLowerCase().includes(query) ||
      String(order.pk || order.id).includes(query) ||
      String(order.qr_code || '').toLowerCase().includes(query) ||
      String(order.address || '').toLowerCase().includes(query);

    return matchesTab && matchesSearch;
  });

  const statusTabs = [
    { id: 'all', label: 'Barchasi', count: orders.length },
    { id: 'new', label: 'Yangi', count: newCount },
    { id: 'accepted', label: 'Qabul qilingan', count: acceptedCount },
    { id: 'ready', label: 'Tayyor', count: readyCount },
    { id: 'delivering', label: 'Yetkazilmoqda', count: deliveringCount },
    { id: 'delivered', label: 'Yetkazib berilgan', count: deliveredCount },
    { id: 'later', label: 'Keyin oladi', count: laterCount },
    { id: 'hold', label: 'Hold', count: holdCount },
    { id: 'calback', label: 'Qayta aloqa', count: callbackCount },
    { id: 'archived', label: 'Arxiv', count: archivedCount },
    { id: 'returned', label: 'Qaytib kelgan', count: returnedCount },
    { id: 'canceled', label: 'Bekor qilingan', count: canceledCount },
    { id: 'audit_history', label: 'Audit Tarixi', count: null },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner */}
      <div className="bg-slate-950 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-60 h-60 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-widest">
              Targetolog, Operator, Kuryer va Superadmin Markazi
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Buyurtmalar Boshqaruvi (11 Status)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Faol foydalanuvchi: <span className="font-bold text-white">{user?.username}</span>
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-2xl text-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-transparent text-white text-xs focus:outline-hidden"
              title="Boshlanish sanasi"
            />
            <span className="text-slate-600">—</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-transparent text-white text-xs focus:outline-hidden"
              title="Tugash sanasi"
            />
          </div>

          <button
            onClick={() => fetchOrders()}
            className="flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-2xl transition cursor-pointer shadow-lg shadow-emerald-600/20"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yangilash</span>
          </button>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">
              Asosiy Balans (Delivered + Archived)
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {mainBalance.toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-emerald-100/80">
              {deliveredOrders.length} ta topshirilgan buyurtma
            </p>
          </div>
          <div className="w-12 h-12 bg-white/15 rounded-2xl flex items-center justify-center">
            <Wallet className="w-6 h-6 text-white" />
          </div>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
              Hold Balans (Jarayonda)
            </span>
            <p className="text-2xl sm:text-3xl font-black">
              {holdBalance.toLocaleString()} <span className="text-sm font-bold text-amber-300">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-400">
              {holdActiveOrders.length} ta aktiv jarayondagi buyurtma
            </p>
          </div>
          <div className="w-12 h-12 bg-amber-400/15 text-amber-400 rounded-2xl flex items-center justify-center border border-amber-400/20">
            <Banknote className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Jami Aylanma (Topshirilgan)
            </span>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {totalSum.toLocaleString()} <span className="text-sm font-bold">so&apos;m</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Umumiy ({totalCount} ta): {allOrdersSum.toLocaleString()} so&apos;m
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-200">
            <Banknote className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
            {statusTabs.map((tab) => {
              const isActive = activeStatusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveStatusTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label} {tab.count !== null ? `(${tab.count})` : ''}
                </button>
              );
            })}
          </div>

          {activeStatusTab !== 'audit_history' && (
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mijoz ismi, telefon raqami yoki buyurtma ID..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {activeStatusTab === 'audit_history' ? (
        <GlobalAuditHistory />
      ) : loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Buyurtmalar yuklanmoqda...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="text-sm font-bold text-red-800">{error}</p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              onClick={fetchOrders}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Qayta urinish
            </button>
            <button
              onClick={() => setIsLoginModalOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Sessiyani yangilash (Login)
            </button>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-extrabold text-slate-800">Buyurtmalar topilmadi</h4>
          <p className="text-xs text-slate-500">
            Tanlangan filtr bo'yicha hech qanday buyurtma mavjud emas.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[11px]">
                <tr>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4">Mijoz</th>
                  <th className="px-5 py-4">Telefon</th>
                  <th className="px-5 py-4">Summa / Tovar</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4">Targetolog / Operator / Kuryer</th>
                  <th className="px-5 py-4">Sana</th>
                  <th className="px-5 py-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const normalizedOrderStatus = normalizeStatus(order.status);
                  const statusConf =
                    STATUS_CONFIG[normalizedOrderStatus] ||
                    STATUS_CONFIG[order.status] || {
                      label: order.status,
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      border: 'border-slate-200',
                      dot: 'bg-slate-400',
                    };
                  const dateStr = order.created_at
                    ? new Date(order.created_at).toLocaleDateString()
                    : 'N/A';
                  const isTargetologOrder = Boolean(
                    order.stream ||
                      order.stream_id ||
                      order.stream_name ||
                      order.affiliate_username ||
                      order.affiliate
                  );
                  const targetologShare = isTargetologOrder
                    ? getOrderAffiliateShare(order)
                    : 0;

                  return (
                    <tr key={order.pk || order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">
                        <div>#{order.pk || order.id}</div>
                        {order.qr_code && (
                          <span className="mt-1 inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-900 text-emerald-400 font-mono text-[10px] font-bold">
                            <QrCode className="w-2.5 h-2.5" />
                            <span>{order.qr_code}</span>
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 flex items-center space-x-2">
                            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              <User className="w-3.5 h-3.5" />
                            </div>
                            <span>{order.customer_name}</span>
                          </div>
                          {getOrderFullAddress(order) && (
                            <p className="text-[11px] text-slate-600 font-medium flex items-start space-x-1">
                              <MapPin className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{getOrderFullAddress(order)}</span>
                            </p>
                          )}
                          {order.comment && (
                            <p className="text-[11px] text-amber-700 font-medium flex items-start space-x-1">
                              <MessageSquare className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                              <span>{order.comment}</span>
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="inline-flex items-center space-x-1.5 text-emerald-600 hover:text-emerald-800 font-bold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{order.customer_phone}</span>
                        </a>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-slate-900 text-sm">
                              {Number(order.price || 0).toLocaleString()} so&apos;m
                            </span>
                            {isTargetologOrder && targetologShare > 0 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-[10px]">
                                Targetolog ulushi: {Number(targetologShare).toLocaleString()} so&apos;m
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 font-medium">
                            {order.product_name || `Tovar #${order.product || "Noma'lum"}`}
                            {order.stream_name
                              ? ` • Oqim: ${order.stream_name}`
                              : order.stream
                              ? ` • Oqim #${order.stream}`
                              : ''}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span
                            className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dot}`} />
                            <span>{statusConf.label}</span>
                          </span>
                          <select
                            value={normalizedOrderStatus}
                            onChange={(e) =>
                              handleQuickStatusUpdate(order.pk || order.id, e.target.value)
                            }
                            className="text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-600 space-y-1">
                        {isTargetologOrder && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                              <span>
                                Targetolog:{' '}
                                {order.affiliate_username ||
                                  order.stream_name ||
                                  `Oqim #${order.stream}`}
                              </span>
                              {targetologShare > 0 && (
                                <span className="px-1.5 py-0.5 rounded-md bg-purple-600 text-white text-[10px] font-extrabold">
                                  Ulush: {Number(targetologShare).toLocaleString()} so&apos;m
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                        {(order.operator_username || order.operator) && (
                          <div className="text-[11px] font-semibold text-slate-700">
                            Op: {order.operator_username || `#${order.operator}`}
                          </div>
                        )}
                        {order.courier_username || order.courier ? (
                          <span className="inline-flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-lg font-bold text-[10px] text-slate-800">
                            <Truck className="w-3 h-3 text-emerald-600" />
                            <span>{order.courier_username || `Kuryer #${order.courier}`}</span>
                          </span>
                        ) : (
                          !order.operator &&
                          !order.operator_username &&
                          !order.stream &&
                          !order.stream_name &&
                          !order.affiliate_username && (
                            <span className="text-slate-400 text-[11px]">Biriktirilmagan</span>
                          )
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-500 font-medium text-[11px]">
                        {dateStr}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForReceipt(order)}
                            title="Chek / QR chop etish"
                            className="inline-flex items-center space-x-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-emerald-600 text-[11px] font-bold transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">Chek / QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForStatus(order)}
                            title="Tahrirlash (Manzil, Izoh, Status)"
                            className="p-2 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForHistory(order)}
                            title="Holat tarixi"
                            className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white transition cursor-pointer"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOrderForStatus && (
        <OrderStatusModal
          order={selectedOrderForStatus}
          onClose={() => setSelectedOrderForStatus(null)}
          onUpdated={fetchOrders}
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
