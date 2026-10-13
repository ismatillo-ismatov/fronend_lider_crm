import React, { useState, useEffect } from 'react';
import { ordersService } from '../../services/ordersService';
import { History, User, Clock, AlertCircle, Loader2, RefreshCw, ArrowRight } from 'lucide-react';

export default function GlobalAuditHistory() {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ordersService.getOrderHistory();
      setHistoryList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError('Audit tarixini yuklashda xatolik yuz berdi. Backend API ni tekshiring.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Umumiy Holatlar Tarixi (Audit Log)</h3>
            <p className="text-xs text-slate-500">
              Barcha buyurtmalar bo'yicha qilingan status o'zgarishlari qaydnomasi (GET /api/orders/history/)
            </p>
          </div>
        </div>
        <button
          onClick={fetchHistory}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Yangilash</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center space-y-2">
          <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
          <p className="text-xs text-slate-500">Audit ma'lumotlari yuklanmoqda...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" />
          <p className="text-xs text-red-800">{error}</p>
        </div>
      ) : historyList.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          Hozircha audit tarixi yozuvlari mavjud emas.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Buyurtma</th>
                <th className="px-4 py-3">O'zgartirgan Hodim</th>
                <th className="px-4 py-3">Oldingi Holat</th>
                <th className="px-4 py-3">Yangi Holat</th>
                <th className="px-4 py-3">O'zgartirilgan Vaqt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {historyList.map((item, idx) => {
                const date = item.changed_at ? new Date(item.changed_at).toLocaleString() : 'N/A';
                return (
                  <tr key={item.id || idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-500">#{item.id || idx + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      Buyurtma #{item.order}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="inline-flex items-center space-x-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.operator_name || (item.operator ? `Operator #${item.operator}` : 'Admin')}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 uppercase">
                        {item.from_status || 'Dastlabki'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-100 text-purple-700 uppercase">
                        {item.to_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      <span className="inline-flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{date}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
