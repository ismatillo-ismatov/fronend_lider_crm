import React, { useState, useEffect } from 'react';
import { usersService } from '../../../services/usersService';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  RefreshCw,
  Search,
  Phone,
  Shield,
  Megaphone,
  Headphones,
  Truck,
  Loader2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const ROLE_META = {
  affiliate: {
    label: 'Targetolog / Reklamachi',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: Megaphone,
  },
  operator: {
    label: 'Operator',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Headphones,
  },
  oprator: {
    label: 'Operator',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Headphones,
  },
  courier: {
    label: 'Kuryer',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Truck,
  },
  admin: {
    label: 'Superadmin',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Shield,
  },
};

const APPROVAL_META = {
  pending: {
    label: 'Tasdiqlash kutilmoqda',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  approved: {
    label: 'Tasdiqlangan (Faol)',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rad etilgan',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

export default function UsersApprovalAdminSection({
  defaultRole = 'all',
  title = 'Foydalanuvchilar va Tasdiqlash Markazi',
  subtitle = "Yangi ro'yxatdan o'tgan Targetolog, Operator va Kuryerlarni tasdiqlash yoki rad etish",
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState(defaultRole);
  const [approvalTab, setApprovalTab] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [actionBanner, setActionBanner] = useState(null);

  useEffect(() => {
    setRoleFilter(defaultRole);
  }, [defaultRole]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await usersService.getUsers({
        role: roleFilter !== 'all' ? roleFilter : undefined,
      });
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const handleApprove = async (u) => {
    const uid = u.id || u.pk || u.username;
    setProcessingId(uid);
    setActionBanner(null);
    try {
      await usersService.approveUser(u);
      setActionBanner({
        type: 'success',
        text: `${u.username} muvaffaqiyatli tasdiqlandi! Endi foydalanuvchi o'z paneliga login qilishi mumkin.`,
      });
      await fetchUsers();
    } catch (err) {
      console.error(err);
      setActionBanner({
        type: 'error',
        text: "Foydalanuvchini tasdiqlashda xatolik yuz berdi.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (u) => {
    const uid = u.id || u.pk || u.username;
    setProcessingId(uid);
    setActionBanner(null);
    try {
      await usersService.rejectUser(u);
      setActionBanner({
        type: 'error',
        text: `${u.username} so'rovi rad etildi.`,
      });
      await fetchUsers();
    } catch (err) {
      console.error(err);
      setActionBanner({
        type: 'error',
        text: "Foydalanuvchini rad etishda xatolik yuz berdi.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const getEffectiveStatus = (u) => {
    if (u.approval_status === 'rejected' || u.status === 'rejected') return 'rejected';
    if (
      u.approval_status === 'pending' ||
      u.status === 'pending' ||
      u.is_active === false
    ) {
      return 'pending';
    }
    return 'approved';
  };

  const pendingCount = users.filter((u) => getEffectiveStatus(u) === 'pending').length;
  const approvedCount = users.filter((u) => getEffectiveStatus(u) === 'approved').length;
  const rejectedCount = users.filter((u) => getEffectiveStatus(u) === 'rejected').length;

  const filteredUsers = users.filter((u) => {
    const st = getEffectiveStatus(u);
    const matchesTab = approvalTab === 'all' ? true : st === approvalTab;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.first_name && u.first_name.toLowerCase().includes(q)) ||
      (u.last_name && u.last_name.toLowerCase().includes(q)) ||
      (u.phone_number && u.phone_number.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-950 text-emerald-400 flex items-center justify-center shadow-md">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
              {pendingCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black">
                  {pendingCount} ta kutmoqda
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Login, ism yoki telefon..."
              className="pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">Barcha rollar</option>
            <option value="affiliate">Targetolog / Reklamachi</option>
            <option value="operator">Operatorlar</option>
            <option value="courier">Kuryerlar</option>
          </select>

          <button
            type="button"
            onClick={fetchUsers}
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-2xs">
        {[
          {
            id: 'pending',
            label: 'Tasdiqlashni kutayotganlar (Pending)',
            count: pendingCount,
            badgeCls: 'bg-amber-500 text-slate-950',
          },
          {
            id: 'approved',
            label: 'Tasdiqlanganlar (Faol)',
            count: approvedCount,
            badgeCls: 'bg-emerald-500 text-white',
          },
          {
            id: 'rejected',
            label: 'Rad etilganlar',
            count: rejectedCount,
            badgeCls: 'bg-red-500 text-white',
          },
          {
            id: 'all',
            label: 'Barchasi',
            count: users.length,
            badgeCls: 'bg-slate-700 text-white',
          },
        ].map((tab) => {
          const active = approvalTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setApprovalTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                active
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  active ? tab.badgeCls : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {actionBanner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${
            actionBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {actionBanner.type === 'success' ? (
              < UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <UserX className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{actionBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-[11px] underline ml-4 cursor-pointer"
          >
            Yopish
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">
              Foydalanuvchilar ro'yxati yuklanmoqda...
            </p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center space-y-2 p-6">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-extrabold text-slate-800">
              Foydalanuvchilar topilmadi
            </h4>
            <p className="text-xs text-slate-500">
              Tanlangan holat bo'yicha hozircha so'rovlar mavjud emas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Foydalanuvchi (Login / Ism)</th>
                  <th className="px-5 py-4">Rol</th>
                  <th className="px-5 py-4">Telefon</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4">Ro'yxatdan o'tgan sana</th>
                  <th className="px-5 py-4 text-right">Tasdiqlash / Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const uid = u.id || u.pk || u.username;
                  const roleInfo = ROLE_META[u.role] || ROLE_META.affiliate;
                  const RoleIcon = roleInfo.icon;
                  const effStatus = getEffectiveStatus(u);
                  const stInfo = APPROVAL_META[effStatus] || APPROVAL_META.pending;
                  const StIcon = stInfo.icon;
                  const isBusy = processingId === uid;

                  return (
                    <tr key={uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{uid}</td>
                      <td className="px-5 py-4">
                        <div className="font-extrabold text-slate-900 text-sm">
                          {u.username}
                        </div>
                        {(u.first_name || u.last_name) && (
                          <div className="text-[11px] text-slate-500 font-medium">
                            {[u.first_name, u.last_name].filter(Boolean).join(' ')}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${roleInfo.badge}`}
                        >
                          <RoleIcon className="w-3.5 h-3.5" />
                          <span>{roleInfo.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {u.phone_number || u.phone ? (
                          <a
                            href={`tel:${u.phone_number || u.phone}`}
                            className="inline-flex items-center space-x-1 text-emerald-600 hover:underline font-bold"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{u.phone_number || u.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${stInfo.cls}`}
                        >
                          <StIcon className="w-3.5 h-3.5" />
                          <span>{stInfo.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 font-medium">
                        {u.created_at || u.date_joined
                          ? new Date(u.created_at || u.date_joined).toLocaleString()
                          : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center space-x-2">
                          {effStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprove(u)}
                              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-xs transition cursor-pointer"
                            >
                              ✅ Tasdiqlash
                            </button>
                          )}
                          {effStatus !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(u)}
                              className="px-3.5 py-2 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 font-extrabold rounded-xl text-xs transition cursor-pointer"
                            >
                              ❌ Rad etish
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
