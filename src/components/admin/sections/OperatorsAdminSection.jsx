import React, { useState, useEffect } from 'react';
import { Headphones, Search, CheckCircle, Clock, Phone, FileText } from 'lucide-react';
import UsersApprovalAdminSection from './UsersApprovalAdminSection';
import AdminPaymentRequestsSection from './AdminPaymentRequestsSection';
import { getRegionLabel, usersService } from '../../../services/usersService';
import { getOrderOperatorReward } from '../../../services/ordersService';

export default function OperatorsAdminSection({ orders = [], onSelectOrder }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [registeredOperators, setRegisteredOperators] = useState([]);

  useEffect(() => {
    let mounted = true;
    const loadOperators = () => {
      usersService
        .getUsers({ role: 'operator' })
        .then((list) => {
          if (mounted) {
            setRegisteredOperators(Array.isArray(list) ? list : []);
          }
        })
        .catch(() => {});
    };

    loadOperators();
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_users_sync') {
        loadOperators();
      }
    };
    window.addEventListener('users:updated', loadOperators);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', loadOperators);
    return () => {
      mounted = false;
      window.removeEventListener('users:updated', loadOperators);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', loadOperators);
    };
  }, []);

  const operatorsMap = {};

  // 1. Ro'yxatdagi operatorlarni joylaymiz
  registeredOperators.forEach((u) => {
    const key = (u.username || String(u.id)).toLowerCase();
    if (!key) return;
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ');
    operatorsMap[key] = {
      id: u.id || key,
      username: u.username || `Operator #${u.id}`,
      fullName: fullName || u.username || `Operator #${u.id}`,
      phone: u.phone_number || u.phone || '',
      region: getRegionLabel(u.region || 'tashkent_sh'),
      approvalStatus:
        u.approval_status || (u.is_active === false ? 'pending' : 'approved'),
      ordersCount: 0,
      readyOrders: 0,
      deliveredOrders: 0,
      holdCallbackOrders: 0,
      canceledOrders: 0,
      earnedReward: 0,
    };
  });

  // 2. Buyurtmalardagi operatorlarni va ularning statistikasini hisoblaymiz
  orders.forEach((o) => {
    if (!o.operator && !o.operator_username) return;
    const uname = o.operator_username || `operator_${o.operator}`;
    const key = String(uname).toLowerCase();

    if (!operatorsMap[key]) {
      operatorsMap[key] = {
        id: o.operator || key,
        username: uname,
        fullName: o.operator_username || `Operator #${o.operator}`,
        phone: '',
        region: getRegionLabel('tashkent_sh'),
        approvalStatus: 'approved',
        ordersCount: 0,
        readyOrders: 0,
        deliveredOrders: 0,
        holdCallbackOrders: 0,
        canceledOrders: 0,
        earnedReward: 0,
      };
    }

    const entry = operatorsMap[key];
    entry.ordersCount += 1;

    const st = String(o.status || '').toLowerCase();
    if (st === 'ready' || st === 'accepted' || st === 'delivering') {
      entry.readyOrders += 1;
    } else if (st === 'delivered' || st === 'archived') {
      entry.deliveredOrders += 1;
      entry.earnedReward += getOrderOperatorReward(o);
    } else if (st === 'hold' || st === 'calback' || st === 'callback' || st === 'later') {
      entry.holdCallbackOrders += 1;
    } else if (st === 'canceled' || st === 'returned') {
      entry.canceledOrders += 1;
    }
  });

  const operatorsList = Object.values(operatorsMap).filter((op) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      op.username.toLowerCase().includes(q) ||
      op.fullName.toLowerCase().includes(q) ||
      op.phone.toLowerCase().includes(q) ||
      String(op.id).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <UsersApprovalAdminSection
        defaultRole="operator"
        title="Operatorlar Ro'yxati va Yangi So'rovlarni Tasdiqlash"
        subtitle="Call-center operatorlarini ko'rish, yangi operatorlarni tasdiqlash (Approve) yoki rad etish (Reject)"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Call-Center Operatorlari va Samaradorlik
            </h2>
            <p className="text-xs text-slate-500">
              Tizimdagi barcha operatorlar va ular qayta ishlagan buyurtmalar ko&apos;rsatkichi
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Operator qidirish..."
              className="pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          {onSelectOrder && (
            <button
              type="button"
              onClick={onSelectOrder}
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Barcha buyurtmalar</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
              <tr>
                <th className="px-5 py-4"># ID</th>
                <th className="px-5 py-4">Operator</th>
                <th className="px-5 py-4">Telefon</th>
                <th className="px-5 py-4">Holati</th>
                <th className="px-5 py-4">Jami Qabul</th>
                <th className="px-5 py-4">Tayyor / Yo&apos;lda</th>
                <th className="px-5 py-4">Topshirilgan</th>
                <th className="px-5 py-4">Topilgan Ulush</th>
                <th className="px-5 py-4">Hold / Aloqa</th>
                <th className="px-5 py-4">Bekor qilingan</th>
                <th className="px-5 py-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {operatorsList.map((op) => {
                const isApproved = op.approvalStatus === 'approved';
                const isRejected = op.approvalStatus === 'rejected';
                const isPending = op.approvalStatus === 'pending' || (!isApproved && !isRejected);
                return (
                  <tr key={op.username} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 font-extrabold text-slate-900">#{op.id}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center font-bold">
                          <Headphones className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{op.username}</p>
                          <p className="text-[11px] text-slate-500">
                            {op.fullName} • {op.region}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {op.phone ? (
                        <a
                          href={`tel:${op.phone}`}
                          className="inline-flex items-center space-x-1 text-emerald-600 hover:underline font-bold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{op.phone}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {isApproved ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Faol</span>
                        </span>
                      ) : isRejected ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-bold border border-red-200">
                          <Clock className="w-3 h-3 text-red-600" />
                          <span>Rad etilgan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>Kutmoqda</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-extrabold text-slate-800">
                      {op.ordersCount} ta
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                        {op.readyOrders} ta
                      </span>
                    </td>
                    <td className="px-5 py-4 font-extrabold text-emerald-600">
                      {op.deliveredOrders} ta
                    </td>
                    <td className="px-5 py-4 font-black text-slate-900">
                      {Number(op.earnedReward || 0).toLocaleString()} so&apos;m
                    </td>
                    <td className="px-5 py-4 font-bold text-cyan-700">
                      {op.holdCallbackOrders} ta
                    </td>
                    <td className="px-5 py-4 font-bold text-rose-600">
                      {op.canceledOrders} ta
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center space-x-2">
                        {isPending && (
                          <button
                            type="button"
                            onClick={() =>
                              usersService
                                .approveUser({ id: op.id, username: op.username, role: 'operator' })
                                .then(() =>
                                  usersService
                                    .getUsers({ role: 'operator', _force: true })
                                    .then((list) =>
                                      setRegisteredOperators(Array.isArray(list) ? list : [])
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
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operatorlarning Pul Yechish So'rovlari */}
      <AdminPaymentRequestsSection defaultRole="operator" />
    </div>
  );
}
