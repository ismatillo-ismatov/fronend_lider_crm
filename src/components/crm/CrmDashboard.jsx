import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ordersService } from '../../services/ordersService';
import OrderStatusModal from './OrderStatusModal';
import OrderHistoryModal from './OrderHistoryModal';
import GlobalAuditHistory from './GlobalAuditHistory';
import {
  ShoppingBag,
  TrendingUp,
  Clock,
  Truck,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Search,
  RefreshCw,
  Edit,
  History,
  Phone,
  User,
  LogIn,
  Loader2,
  AlertCircle,
  DollarSign,
  Package,
} from 'lucide-react';

const STATUS_CONFIG = {
  new: { label: 'Yangi', bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  ready: { label: 'Tayyor', bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
  delivering: { label: 'Yetkazilmoqda', bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  hold: { label: 'Hold', bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  archived: { label: 'Arxiv', bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' },
  returned: { label: 'Qaytarilgan', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
};

export default function CrmDashboard() {
  const { isAuthenticated, user, setIsLoginModalOpen } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [activeStatusTab, setActiveStatusTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState(null);

  const fetchOrders = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await ordersService.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setError('Avtorizatsiya eskirgan. Qaytadan tizimga kiring.');
      } else {
        setError('Buyurtmalarni yuklashda xatolik yuz berdi. Backend serverni tekshiring.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated]);

  // If not logged in
  if (!isAuthenticated) {
    return (
      <div className="py-16 max-w-xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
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
          className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/25 transition cursor-pointer"
        >
          <LogIn className="w-5 h-5" />
          <span>Tizimga Kirish (JWT Token)</span>
        </button>
      </div>
    );
  }

  // Calculate statistics
  const totalCount = orders.length;
  const newCount = orders.filter((o) => o.status === 'new').length;
  const readyCount = orders.filter((o) => o.status === 'ready').length;
  const deliveringCount = orders.filter((o) => o.status === 'delivering').length;
  const archivedCount = orders.filter((o) => o.status === 'archived').length;
  const holdCount = orders.filter((o) => o.status === 'hold').length;
  const returnedCount = orders.filter((o) => o.status === 'returned').length;

  const totalSum = orders.reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0);

  // Filter orders
  const filteredOrders = orders.filter((order) => {
    const matchesTab = activeStatusTab === 'all' || order.status === activeStatusTab;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      order.customer_name?.toLowerCase().includes(query) ||
      order.customer_phone?.toLowerCase().includes(query) ||
      String(order.pk || order.id).includes(query);

    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-8 pb-16">
      {/* Top Banner / Welcome */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Operator / Kuryer Paneli
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Buyurtmalar Boshqaruvi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Xush kelibsiz, <span className="font-semibold text-slate-800">{user?.username}</span>!
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchOrders}
            className="flex items-center space-x-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Ma'lumotlarni Yangilash</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Jami</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalCount}</p>
          <p className="text-[11px] text-slate-400">barcha buyurtmalar</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-blue-100 bg-blue-50/20 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-blue-700">
            <span className="text-xs font-medium">Yangi</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-blue-700">{newCount}</p>
          <p className="text-[11px] text-blue-600/70">ko'rib chiqilishi kerak</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-100 bg-amber-50/20 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-medium">Tayyor</span>
            <CheckCircle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-700">{readyCount}</p>
          <p className="text-[11px] text-amber-600/70">kuryerga tayyor</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-purple-100 bg-purple-50/20 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-purple-700">
            <span className="text-xs font-medium">Yetkazilmoqda</span>
            <Truck className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-purple-700">{deliveringCount}</p>
          <p className="text-[11px] text-purple-600/70">yo'lda</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-100 bg-emerald-50/20 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-medium">Arxiv</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">{archivedCount}</p>
          <p className="text-[11px] text-emerald-600/70">yakunlangan</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Tushum ($)</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">
            {totalSum > 999 ? `${(totalSum / 1000).toFixed(1)}k` : totalSum.toFixed(0)}
          </p>
          <p className="text-[11px] text-slate-400">jami summa</p>
        </div>
      </div>

      {/* Tabs and Search Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          {/* Status Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveStatusTab('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Barchasi ({orders.length})
            </button>
            <button
              onClick={() => setActiveStatusTab('new')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'new'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              Yangi ({newCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('ready')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'ready'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
              }`}
            >
              Tayyor ({readyCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('delivering')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'delivering'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              Yetkazilmoqda ({deliveringCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('hold')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'hold'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
              }`}
            >
              Hold ({holdCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('archived')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'archived'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              Arxiv ({archivedCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('returned')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'returned'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              Qaytarilgan ({returnedCount})
            </button>
            <button
              onClick={() => setActiveStatusTab('audit_history')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeStatusTab === 'audit_history'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              Audit Tarixi
            </button>
          </div>

          {/* Search bar */}
          {activeStatusTab !== 'audit_history' && (
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mijoz ismi, telefon, ID..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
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
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm text-slate-500">Buyurtmalar ro'yxati yuklanmoqda...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            onClick={fetchOrders}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-xl transition cursor-pointer"
          >
            Qayta urinish
          </button>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">Buyurtmalar topilmadi</h4>
          <p className="text-xs text-slate-500">
            Tanlangan parametrlar bo'yicha hech qanday buyurtma mavjud emas.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Mijoz</th>
                  <th className="px-5 py-3.5">Telefon</th>
                  <th className="px-5 py-3.5">Mahsulot / Narx</th>
                  <th className="px-5 py-3.5">Holati</th>
                  <th className="px-5 py-3.5">Kuryer</th>
                  <th className="px-5 py-3.5">Sana</th>
                  <th className="px-5 py-3.5 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const statusConf = STATUS_CONFIG[order.status] || {
                    label: order.status,
                    bg: 'bg-slate-100',
                    text: 'text-slate-700',
                    border: 'border-slate-200',
                  };
                  const dateStr = order.created_at
                    ? new Date(order.created_at).toLocaleDateString()
                    : 'N/A';

                  return (
                    <tr key={order.pk || order.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* ID */}
                      <td className="px-5 py-4 font-bold text-slate-900">
                        #{order.pk || order.id}
                      </td>

                      {/* Customer Name */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-800 flex items-center space-x-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{order.customer_name}</span>
                        </div>
                      </td>

                      {/* Customer Phone */}
                      <td className="px-5 py-4">
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 font-medium"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{order.customer_phone}</span>
                        </a>
                      </td>

                      {/* Product & Price */}
                      <td className="px-5 py-4">
                        <div>
                          <span className="font-bold text-slate-900">
                            {Number(order.price).toLocaleString()} $
                          </span>
                          <p className="text-[11px] text-slate-400">
                            Mahsulot #{order.product || 'Noma\'lum'}
                          </p>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                        >
                          {statusConf.label}
                        </span>
                      </td>

                      {/* Courier */}
                      <td className="px-5 py-4 text-slate-600">
                        {order.courier ? (
                          <span className="inline-flex items-center space-x-1 bg-slate-100 px-2 py-0.5 rounded-md font-medium text-[11px]">
                            <Truck className="w-3 h-3 text-slate-500" />
                            <span>Kuryer #{order.courier}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Biriktirilmagan</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4 text-slate-500 text-[11px]">
                        {dateStr}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            onClick={() => setSelectedOrderForStatus(order)}
                            title="Holatni o'zgartirish"
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setSelectedOrderForHistory(order)}
                            title="Holat tarixi"
                            className="p-1.5 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition cursor-pointer"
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

      {/* Status Edit Modal */}
      {selectedOrderForStatus && (
        <OrderStatusModal
          order={selectedOrderForStatus}
          onClose={() => setSelectedOrderForStatus(null)}
          onUpdated={fetchOrders}
        />
      )}

      {/* History Modal */}
      {selectedOrderForHistory && (
        <OrderHistoryModal
          order={selectedOrderForHistory}
          onClose={() => setSelectedOrderForHistory(null)}
        />
      )}
    </div>
  );
}
