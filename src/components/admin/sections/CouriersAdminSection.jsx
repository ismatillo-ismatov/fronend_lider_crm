import React, { useState } from 'react';
import { Bike, Plus, Search, CheckCircle } from 'lucide-react';
import UsersApprovalAdminSection from './UsersApprovalAdminSection';

export default function CouriersAdminSection({ orders = [], onSelectOrder }) {
  const [searchQuery, setSearchQuery] = useState('');

  const courierOrders = orders.filter((o) => o.courier);

  const couriersMap = {};
  courierOrders.forEach((o) => {
    const id = o.courier;
    if (!couriersMap[id]) {
      couriersMap[id] = {
        id,
        name: `Kuryer #${id}`,
        ordersCount: 0,
        activeOrders: 0,
        deliveredOrders: 0,
      };
    }
    couriersMap[id].ordersCount += 1;
    if (o.status === 'delivering' || o.status === 'ready') {
      couriersMap[id].activeOrders += 1;
    }
    if (o.status === 'archived') {
      couriersMap[id].deliveredOrders += 1;
    }
  });

  if (!couriersMap[3]) {
    couriersMap[3] = {
      id: 3,
      name: 'Alisher (Kuryer)',
      ordersCount: courierOrders.filter((o) => o.courier === 3).length,
      activeOrders: courierOrders.filter((o) => o.courier === 3 && (o.status === 'delivering' || o.status === 'ready')).length,
      deliveredOrders: courierOrders.filter((o) => o.courier === 3 && o.status === 'archived').length,
    };
  }

  const couriersList = Object.values(couriersMap).filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || String(c.id).includes(searchQuery)
  );

  return (
    <div className="space-y-8">
      <UsersApprovalAdminSection
        defaultRole="courier"
        title="Kuryerlar Ro'yxati va Yangi Kuryerlarni Tasdiqlash"
        subtitle="Yangi ro'yxatdan o'tgan kuryerlarni tasdiqlash (Approve) yoki rad etish (Reject)"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Kuryerlar Xizmati
            </h2>
            <p className="text-xs text-slate-500">
              Tizimdagi kuryerlar va ularga biriktirilgan paketlar nazorati
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kuryer qidirish..."
              className="pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <button
            type="button"
            onClick={onSelectOrder}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buyurtma biriktirish</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
              <tr>
                <th className="px-5 py-4"># ID</th>
                <th className="px-5 py-4">Kuryer</th>
                <th className="px-5 py-4">Holati</th>
                <th className="px-5 py-4">Jami Paketlar</th>
                <th className="px-5 py-4">Yo'lda</th>
                <th className="px-5 py-4">Topshirilgan</th>
                <th className="px-5 py-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {couriersList.map((courier) => (
                <tr key={courier.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-4 font-extrabold text-slate-900">#{courier.id}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center font-bold">
                        <Bike className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{courier.name}</p>
                        <p className="text-[11px] text-slate-400">ID: {courier.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>Faol</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 font-extrabold text-slate-800">{courier.ordersCount} ta</td>
                  <td className="px-5 py-4">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                      {courier.activeOrders} ta
                    </span>
                  </td>
                  <td className="px-5 py-4 font-extrabold text-emerald-600">
                    {courier.deliveredOrders} ta
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={onSelectOrder}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white font-bold rounded-xl text-xs transition cursor-pointer"
                    >
                      Buyurtmalari
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
