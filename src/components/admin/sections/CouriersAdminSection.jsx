import React, { useState } from 'react';
import { Bike, Plus, Search, Truck, Phone, User, CheckCircle, Package, ExternalLink } from 'lucide-react';

export default function CouriersAdminSection({ orders = [], onSelectOrder }) {
  const [searchQuery, setSearchQuery] = useState('');

  // Extract unique couriers or courier assignments from orders
  const courierOrders = orders.filter((o) => o.courier);

  // Group orders by courier ID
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

  // Also include known courier Alisher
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
    <div className="space-y-6">
      {/* Top action bar matching screenshot style */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center space-x-2">
            <Bike className="w-6 h-6 text-emerald-600" />
            <span>Kuryerlar Ro'yxati</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tizimdagi kuryerlar va ularga biriktirilgan buyurtmalar nazorati
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kuryer qidirish..."
              className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>

          <button
            type="button"
            className="flex items-center space-x-1.5 px-4 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Kuryer qo'shish</span>
          </button>
        </div>
      </div>

      {/* Couriers Cards / Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#222d32] text-[#b8c7ce] uppercase font-semibold text-[11px] tracking-wider">
            <tr>
              <th className="px-5 py-3.5"># ID</th>
              <th className="px-5 py-3.5">Kuryer</th>
              <th className="px-5 py-3.5">Holati</th>
              <th className="px-5 py-3.5">Jami Buyurtmalar</th>
              <th className="px-5 py-3.5">Yetkazilmoqda</th>
              <th className="px-5 py-3.5">Muvaffaqiyatli</th>
              <th className="px-5 py-3.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {couriersList.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-5 py-8 text-center text-slate-400">
                  Hozircha kuryerlar ma'lumoti topilmadi
                </td>
              </tr>
            ) : (
              couriersList.map((courier, idx) => (
                <tr key={courier.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-4 font-bold text-slate-800">#{courier.id}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                        <Bike className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{courier.name}</p>
                        <p className="text-[11px] text-slate-400">ID: {courier.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200">
                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>Online / Faol</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 font-bold text-slate-700">{courier.ordersCount} ta</td>
                  <td className="px-5 py-4">
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 font-bold text-[11px]">
                      {courier.activeOrders} ta
                    </span>
                  </td>
                  <td className="px-5 py-4 font-semibold text-emerald-600">
                    {courier.deliveredOrders} ta
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition cursor-pointer"
                    >
                      Batafsil
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
