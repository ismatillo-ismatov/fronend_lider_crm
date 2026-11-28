import React, { useState, useEffect } from 'react';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  Phone,
  User,
  Bike,
  Edit,
  History,
  CornerUpLeft,
  ArrowRight,
} from 'lucide-react';
import { ordersService } from '../../../services/ordersService';
import { usersService } from '../../../services/usersService';
import { STATUS_CONFIG, STATUS_OPTIONS } from '../../../utils/orderStatusConfig';
import OrderStatusModal from '../../crm/OrderStatusModal';
import OrderHistoryModal from '../../crm/OrderHistoryModal';
import OrderReceiptModal, { getOrderFullAddress } from '../../crm/OrderReceiptModal';
import {
  Printer,
  QrCode,
  MapPin,
  MessageSquare,
} from 'lucide-react';

const normalizeStatus = (st) => {
  const s = String(st || '').trim().toLowerCase();
  if (s === 'callback') return 'calback';
  return s;
};

const COURIER_PACKAGE_STATUSES = new Set([
  'ready',
  'delivering',
  'later',
  'delivered',
  'archived',
  'returned',
]);

export default function CourierPackagesAdminSection({ orders: propOrders = [] }) {
  const [orders, setOrders] = useState(propOrders);
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all_packages');
  const [selectedCourierFilter, setSelectedCourierFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState(null);
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState(null);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordList, courierList] = await Promise.all([
        ordersService.getOrders().catch(() => []),
        usersService.getUsers({ role: 'courier' }).catch(() => []),
      ]);
      if (Array.isArray(ordList)) setOrders(ordList);
      if (Array.isArray(courierList)) setCouriers(courierList);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (Array.isArray(propOrders) && propOrders.length > 0) {
      setOrders(propOrders);
    }
  }, [propOrders]);

  useEffect(() => {
    loadData(true);
    const handleSync = () => loadData(true);
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_sync_signal' || e.key === 'lider_crm_order_overrides') {
        loadData(true);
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
  }, []);

  const isCourierPackage = (order) => {
    const st = normalizeStatus(order.status);
    return (
      COURIER_PACKAGE_STATUSES.has(st) ||
      Boolean(order.courier) ||
      Boolean(order.courier_username)
    );
  };

  const courierPackages = orders.filter(isCourierPackage);
  // Agar hali bironta buyurtma kuryer bosqichiga o'tmagan bo'lsa, jadval bo'sh ko'rinmasligi uchun barcha buyurtmalarni ko'rsatamiz
  const basePackagesList = courierPackages.length > 0 ? courierPackages : orders;

  const countStatus = (list, statuses) => {
    const set = new Set(Array.isArray(statuses) ? statuses : [statuses]);
    return list.filter((o) => set.has(normalizeStatus(o.status))).length;
  };

  const readyCount = countStatus(orders, 'ready');
  const deliveringCount = countStatus(orders, 'delivering');
  const laterCount = countStatus(orders, 'later');
  const deliveredCount = countStatus(orders, ['delivered', 'archived']);
  const returnedCount = countStatus(orders, 'returned');
  const operatorStageCount = countStatus(orders, ['new', 'accepted', 'hold', 'calback']);

  const deliveredSum = orders
    .filter((o) => ['delivered', 'archived'].includes(normalizeStatus(o.status)))
    .reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0);

  const inTransitSum = orders
    .filter((o) => ['ready', 'delivering', 'later'].includes(normalizeStatus(o.status)))
    .reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0);

  const handleQuickStatusUpdate = async (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        String(o.pk || o.id) === String(orderId) ? { ...o, status: newStatus } : o
      )
    );
    await ordersService.updateOrder(orderId, { status: newStatus });
    loadData(true);
  };

  const handleAssignCourier = async (order, courierValue) => {
    const orderId = order.pk || order.id;
    if (!courierValue) {
      setOrders((prev) =>
        prev.map((o) =>
          String(o.pk || o.id) === String(orderId)
            ? { ...o, courier: null, courier_username: '' }
            : o
        )
      );
      await ordersService.updateOrder(orderId, { courier: null, courier_username: '' });
      loadData(true);
      return;
    }

    const foundCourier = couriers.find(
      (c) => String(c.id) === String(courierValue) || String(c.username) === String(courierValue)
    );
    const courierId = foundCourier?.id ?? courierValue;
    const courierUsername =
      foundCourier?.username ||
      foundCourier?.full_name ||
      `Kuryer #${courierValue}`;

    const nextStatus =
      normalizeStatus(order.status) === 'new' || normalizeStatus(order.status) === 'accepted'
        ? 'ready'
        : order.status;

    setOrders((prev) =>
      prev.map((o) =>
        String(o.pk || o.id) === String(orderId)
          ? {
              ...o,
              courier: courierId,
              courier_username: courierUsername,
              status: nextStatus,
            }
          : o
      )
    );

    await ordersService.updateOrder(orderId, {
      courier: courierId,
      courier_username: courierUsername,
      status: nextStatus,
    });
    loadData(true);
  };

  const tabs = [
    {
      id: 'all_packages',
      label: 'Barcha Kuryer Paketlari',
      count: basePackagesList.length,
    },
    { id: 'ready', label: 'Dostafkaga tayyor', count: readyCount },
    { id: 'delivering', label: "Yo'lda (Yetkazilmoqda)", count: deliveringCount },
    { id: 'later', label: 'Keyin oladi', count: laterCount },
    { id: 'delivered', label: 'Topshirilgan', count: deliveredCount },
    { id: 'returned', label: 'Qaytib kelgan', count: returnedCount },
    {
      id: 'operator_stage',
      label: 'Yangi / Operator bosqichida',
      count: operatorStageCount,
    },
  ];

  const filteredOrders = orders.filter((order) => {
    const st = normalizeStatus(order.status);

    let matchesTab = true;
    if (activeTab === 'all_packages') {
      matchesTab = courierPackages.length > 0 ? isCourierPackage(order) : true;
    } else if (activeTab === 'delivered') {
      matchesTab = st === 'delivered' || st === 'archived';
    } else if (activeTab === 'operator_stage') {
      matchesTab = ['new', 'accepted', 'hold', 'calback'].includes(st);
    } else {
      matchesTab = st === activeTab;
    }

    let matchesCourier = true;
    if (selectedCourierFilter === 'unassigned') {
      matchesCourier = !order.courier && !order.courier_username;
    } else if (selectedCourierFilter !== 'all') {
      const target = String(selectedCourierFilter).toLowerCase();
      matchesCourier =
        String(order.courier || '').toLowerCase() === target ||
        String(order.courier_username || '').toLowerCase() === target;
    }

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(order.pk || order.id).toLowerCase().includes(q) ||
      String(order.customer_name || '').toLowerCase().includes(q) ||
      String(order.customer_phone || '').toLowerCase().includes(q) ||
      String(order.product_name || '').toLowerCase().includes(q) ||
      String(order.courier_username || '').toLowerCase().includes(q) ||
      String(order.qr_code || '').toLowerCase().includes(q) ||
      String(order.address || '').toLowerCase().includes(q);

    return matchesTab && matchesCourier && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-14">
      {/* Header Banner */}
      <div className="bg-slate-950 text-white p-6 sm:p-7 rounded-3xl border border-slate-800 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/25 shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block">
              Logistika va Yetkazib Berish
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Kuryer Paketlari Boshqaruvi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tayyor paketlarni kuryerlarga biriktirish, yo&apos;ldagi va topshirilgan tovarlar nazorati
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadData(false)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-2xl transition cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Paketlarni yangilash</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Jami Kuryer Paketlari
            </span>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {basePackagesList.length} ta
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Jarayonda: {inTransitSum.toLocaleString()} so&apos;m
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-amber-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">
              Dostafkaga Tayyor
            </span>
            <p className="text-2xl font-black text-amber-600 mt-1">{readyCount} ta</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Kuryerga topshirishga tayyor</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-teal-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-teal-600 uppercase tracking-widest">
              Yo&apos;lda / Yetkazilmoqda
            </span>
            <p className="text-2xl font-black text-teal-600 mt-1">
              {deliveringCount + laterCount} ta
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Yo&apos;lda: {deliveringCount} • Keyin oladi: {laterCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 border border-teal-200 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-3xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">
              Topshirilgan Paketlar
            </span>
            <p className="text-2xl font-black mt-1">{deliveredCount} ta</p>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              Jami summa: {deliveredSum.toLocaleString()} so&apos;m
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/15 text-white flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Paket ID, mijoz ismi, telefon, tovar yoki kuryer bo'yicha qidirish..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Bike className="w-4 h-4 text-emerald-600 shrink-0" />
            <select
              value={selectedCourierFilter}
              onChange={(e) => setSelectedCourierFilter(e.target.value)}
              className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">Barcha kuryerlar</option>
              <option value="unassigned">Kuryer biriktirilmagan</option>
              {couriers.map((c) => (
                <option key={c.id || c.username} value={c.username || c.id}>
                  {c.full_name || c.username} (@{c.username})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Packages Table */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-800">
            Tanlangan filtr bo&apos;yicha paketlar topilmadi
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Boshqa status tabini tanlang yoki yuqoridagi qidiruv filtrini tozalang.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[11px]">
                <tr>
                  <th className="px-5 py-4">Paket ID</th>
                  <th className="px-5 py-4">Mijoz</th>
                  <th className="px-5 py-4">Tovar / Summa</th>
                  <th className="px-5 py-4">Kuryer Biriktirish</th>
                  <th className="px-5 py-4">Paket Holati</th>
                  <th className="px-5 py-4 text-right">Tezkor Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const orderId = order.pk || order.id;
                  const st = normalizeStatus(order.status);
                  const statusConf =
                    STATUS_CONFIG[st] ||
                    STATUS_CONFIG[order.status] || {
                      label: order.status,
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      border: 'border-slate-200',
                      dot: 'bg-slate-400',
                    };

                  const currentCourierValue =
                    order.courier_username || order.courier || '';

                  return (
                    <tr key={orderId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <span className="font-extrabold text-slate-900 text-sm">
                          #{orderId}
                        </span>
                        {order.qr_code && (
                          <span className="mt-1 inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-900 text-emerald-400 font-mono text-[10px] font-bold">
                            <QrCode className="w-2.5 h-2.5" />
                            <span>{order.qr_code}</span>
                          </span>
                        )}
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString()
                            : ''}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 flex items-center space-x-2">
                            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              <User className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <p>{order.customer_name}</p>
                              <a
                                href={`tel:${order.customer_phone}`}
                                className="inline-flex items-center space-x-1 text-emerald-600 hover:underline text-[11px] font-bold"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{order.customer_phone}</span>
                              </a>
                            </div>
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
                        <span className="font-black text-slate-900 text-sm">
                          {Number(order.price || 0).toLocaleString()} so&apos;m
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium">
                          {order.product_name || `Tovar #${order.product || "Noma'lum"}`}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <select
                            value={currentCourierValue}
                            onChange={(e) => handleAssignCourier(order, e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
                          >
                            <option value="">— Kuryer tanlang —</option>
                            {couriers.map((c) => {
                              const val = c.username || c.id;
                              return (
                                <option key={val} value={val}>
                                  {c.full_name || c.username} (@{c.username})
                                </option>
                              );
                            })}
                            {currentCourierValue &&
                              !couriers.some(
                                (c) =>
                                  String(c.username) === String(currentCourierValue) ||
                                  String(c.id) === String(currentCourierValue)
                              ) && (
                                <option value={currentCourierValue}>
                                  {order.courier_username || `Kuryer #${order.courier}`}
                                </option>
                              )}
                          </select>
                          {(order.operator_username || order.operator) && (
                            <p className="text-[10px] text-slate-400">
                              Op: {order.operator_username || `#${order.operator}`}
                            </p>
                          )}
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
                            value={st}
                            onChange={(e) => handleQuickStatusUpdate(orderId, e.target.value)}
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

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end flex-wrap gap-1.5">
                          {(st === 'new' || st === 'accepted') && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusUpdate(orderId, 'ready')}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Package className="w-3.5 h-3.5" />
                              <span>Paketga tayyorlash</span>
                            </button>
                          )}

                          {st === 'ready' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusUpdate(orderId, 'delivering')}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-600 text-teal-700 hover:text-white border border-teal-200 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Yo&apos;lga chiqarish</span>
                            </button>
                          )}

                          {(st === 'ready' || st === 'delivering' || st === 'later') && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusUpdate(orderId, 'delivered')}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-slate-900 text-white text-[11px] font-bold transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Topshirildi</span>
                            </button>
                          )}

                          {(st === 'ready' || st === 'delivering' || st === 'later') && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusUpdate(orderId, 'returned')}
                              title="Qaytib keldi"
                              className="p-1.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 transition cursor-pointer"
                            >
                              <CornerUpLeft className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedOrderForReceipt(order)}
                            title="Chek / QR chop etish"
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-emerald-600 text-[11px] font-bold transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Chek / QR</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderForStatus(order)}
                            title="Batafsil tahrirlash"
                            className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderForHistory(order)}
                            title="Holat tarixi"
                            className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white transition cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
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
          onUpdated={() => loadData(true)}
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
