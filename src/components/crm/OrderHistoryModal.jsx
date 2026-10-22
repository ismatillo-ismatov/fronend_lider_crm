import React from 'react';
import { X, History, User, Clock } from 'lucide-react';

export default function OrderHistoryModal({ order, onClose }) {
  if (!order) return null;

  const history = order.status_history || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-slate-950 text-white">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-600 rounded-2xl">
              <History className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">
                Holat Tarixi (Audit Log)
              </h3>
              <p className="text-xs text-slate-400">
                Buyurtma #{order.pk || order.id} • {order.customer_name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">Ushbu buyurtmada hali holat o'zgarishi qayd etilmagan.</p>
              <p className="text-xs text-slate-400">
                Dastlabki status: <span className="font-bold text-emerald-600 uppercase">{order.status}</span>
              </p>
            </div>
          ) : (
            <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {history.map((item, idx) => {
                const date = item.changed_at ? new Date(item.changed_at).toLocaleString() : "Noma'lum";
                return (
                  <div key={item.id || idx} className="relative group">
                    <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-emerald-100 border-2 border-emerald-600 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    </div>

                    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                          <User className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{item.operator_name || (item.operator ? `Operator #${item.operator}` : 'Tizim')}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-slate-400 text-[11px] font-medium">
                          <Clock className="w-3 h-3" />
                          <span>{date}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 pt-2 border-t border-slate-200/70 text-xs">
                        <span className="text-slate-500 font-medium">Yangi holat:</span>
                        <span className="px-2.5 py-0.5 rounded-lg uppercase font-extrabold text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {item.to_status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
