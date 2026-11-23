import React, { useState, useEffect } from 'react';
import { Bike, Plus, Search, CheckCircle } from 'lucide-react';
import UsersApprovalAdminSection from './UsersApprovalAdminSection';
import AdminPaymentRequestsSection from './AdminPaymentRequestsSection';
import { usersService } from '../../../services/usersService';
import { getOrderCourierReward } from '../../../services/ordersService';

export default function CouriersAdminSection({ orders = [], onSelectOrder }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [registeredCouriers, setRegisteredCouriers] = useState([]);

  useEffect(() => {
    let mounted = true;
    const loadCouriers = () => {
      usersService
        .getUsers({ role: 'courier' })
        .then((list) => {
          if (mounted && Array.isArray(list)) {
            setRegisteredCouriers(list);
          }
        })
        .catch(() => {});
    };

    loadCouriers();
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_users_sync') {
        loadCouriers();
      }
    };
    window.addEventListener('users:updated', loadCouriers);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', loadCouriers);
    return () => {
      mounted = false;
      window.removeEventListener('users:updated', loadCouriers);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', loadCouriers);
    };
  }, []);

  const couriersMap = {};

  registeredCouriers.forEach((u) => {
    const key = String(u.id || u.username);
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.full_name;
    couriersMap[key] = {
      id: u.id || u.username,
      username: String(u.username || '').toLowerCase(),
      rawUsername: u.username,
      name: fullName ? `${fullName} (@${u.username})` : u.username,
      approvalStatus:
        u.approval_status || (u.is_active === false ? 'pending' : 'approved'),
      ordersCount: 0,
      activeOrders: 0,
      deliveredOrders: 0,
      earnedReward: 0,
    };
  });

  orders.forEach((o) => {
    if (!o.courier && !o.courier_username) return;
    const rawUsername = String(o.courier_username || '').toLowerCase();
    const matchedEntry = Object.values(couriersMap).find(
      (c) =>
        (o.courier && String(c.id) === String(o.courier)) ||
        (rawUsername && c.username === rawUsername)
    );

    const key = matchedEntry
      ? String(matchedEntry.id)
      : String(o.courier || o.courier_username);

    if (!couriersMap[key]) {
      couriersMap[key] = {
        id: o.courier || o.courier_username,
        username: rawUsername,
        name: o.courier_username
          ? `${o.courier_username} (Kuryer)`
          : `Kuryer #${o.courier}`,
        ordersCount: 0,
        activeOrders: 0,
        deliveredOrders: 0,
        earnedReward: 0,
      };
    }

    couriersMap[key].ordersCount += 1;
    const st = String(o.status || '').trim().toLowerCase();
    if (st === 'delivering' || st === 'ready' || st === 'later') {
      couriersMap[key].activeOrders += 1;
    }
    if (st === 'delivered' || st === 'archived') {
      couriersMap[key].deliveredOrders += 1;
      couriersMap[key].earnedReward += getOrderCourierReward(o);
    }
  });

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
                <th className="px-5 py-4">Topilgan Ulush</th>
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
                    {courier.approvalStatus === 'pending' ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                        <span>Kutmoqda</span>
                      </span>
                    ) : courier.approvalStatus === 'rejected' ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-bold border border-red-200">
                        <span>Rad etilgan</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        <span>Faol</span>
                      </span>
                    )}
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
                  <td className="px-5 py-4 font-black text-slate-900">
                    {Number(courier.earnedReward || 0).toLocaleString()} so&apos;m
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center space-x-2">
                      {courier.approvalStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            usersService
                              .approveUser({
                                id: courier.id,
                                username: courier.rawUsername || courier.username,
                                role: 'courier',
                              })
                              .then(() =>
                                usersService
                                  .getUsers({ role: 'courier', _force: true })
                                  .then((list) =>
                                    setRegisteredCouriers(Array.isArray(list) ? list : [])
                                  )
                              )
                              .catch((err) => console.error(err))
                          }
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                        >
                          ✅ Tasdiqlash
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onSelectOrder}
                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white font-bold rounded-xl text-xs transition cursor-pointer"
                      >
                        Buyurtmalari
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Kuryerlarning Pul Yechish So'rovlari */}
      <AdminPaymentRequestsSection defaultRole="courier" />
    </div>
  );
}
