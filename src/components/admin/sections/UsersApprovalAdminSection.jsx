import React, { useState, useEffect } from 'react';
import { getRegionLabel, usersService } from '../../../services/usersService';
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
  MapPin,
} from 'lucide-react';

const ROLE_META = {
  affiliate: {
    label: 'Targetolog / Reklamachi',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: Megaphone,
  },
  affiliete: {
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
    label: 'Tasdiqlash kutmoqda (pending)',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  approved: {
    label: 'Tasdiqlandi (approved)',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rad etildi (rejected)',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

export default function UsersApprovalAdminSection({
  defaultRole = 'all',
  title = 'Foydalanuvchilar va Tasdiqlash Markazi',
  subtitle = "GET /api/users/?approval_status=pending orqali kutayotgan foydalanuvchilarni tasdiqlash yoki rad etish",
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState(defaultRole);
  const [approvalTab, setApprovalTab] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [searchQuery, setSearchQuery] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [actionBanner, setActionBanner] = useState(null);

  useEffect(() => {
    setRoleFilter(defaultRole);
  }, [defaultRole]);

  const fetchUsers = async (
    customStatus = approvalTab,
    customRole = roleFilter,
    force = false,
    silent = false
  ) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const data = await usersService.getUsers({
        role: customRole !== 'all' ? customRole : undefined,
        ...(force ? { _force: true } : {}),
      });
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchUsers(approvalTab, roleFilter);
  }, [roleFilter]);

  useEffect(() => {
    const refreshSilently = () => {
      fetchUsers(approvalTab, roleFilter, true, true);
    };
    const handleStorage = (e) => {
      if (!e || e.key === 'lider_crm_users_sync') {
        refreshSilently();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshSilently();
      }
    };

    window.addEventListener('users:updated', refreshSilently);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshSilently);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('users:updated', refreshSilently);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshSilently);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [approvalTab, roleFilter]);

  const handleApprove = async (u) => {
    const uid = u.id || u.pk || u.username;
    setProcessingId(uid);
    setActionBanner(null);
    try {
      await usersService.approveUser(u);
      await fetchUsers(approvalTab, roleFilter, true, true);
      setActionBanner({
        type: 'success',
        text: `${u.username} (#${u.id || uid}) muvaffaqiyatli tasdiqlandi!`,
      });
    } catch (err) {
      console.error(err);
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Foydalanuvchini tasdiqlashda xatolik yuz berdi.";
      setActionBanner({
        type: 'error',
        text: errMsg,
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
      await fetchUsers(approvalTab, roleFilter, true, true);
      setActionBanner({
        type: 'error',
        text: `${u.username} (#${u.id || uid}) rad etildi.`,
      });
    } catch (err) {
      console.error(err);
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Foydalanuvchini rad etishda xatolik yuz berdi.";
      setActionBanner({
        type: 'error',
        text: errMsg,
      });
    } finally {
      setProcessingId(null);
    }
  };

  const getEffectiveStatus = (u) => {
    if (u.approval_status === 'rejected' || u.status === 'rejected') return 'rejected';
    if (u.approval_status === 'approved' || u.status === 'approved') return 'approved';
    if (
      u.approval_status === 'pending' ||
      u.status === 'pending' ||
      u.is_active === false
    ) {
      return 'pending';
    }
    return 'approved';
  };

  const countByApproval = (st) =>
    users.filter((u) => getEffectiveStatus(u) === st).length;

  const filteredUsers = users.filter((u) => {
    if (approvalTab !== 'all' && getEffectiveStatus(u) !== approvalTab) {
      return false;
    }
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.first_name && u.first_name.toLowerCase().includes(q)) ||
      (u.last_name && u.last_name.toLowerCase().includes(q)) ||
      (u.phone_number && u.phone_number.toLowerCase().includes(q)) ||
      (u.region && u.region.toLowerCase().includes(q)) ||
      (u.region && getRegionLabel(u.region).toLowerCase().includes(q))
    );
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
            <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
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
              placeholder="Login, ism, telefon, hudud..."
              className="pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">Barcha rollar</option>
            <option value="affiliate">Targetolog / Reklamachi (affiliate)</option>
            <option value="operator">Operator (operator)</option>
            <option value="courier">Kuryer (courier)</option>
          </select>

          <button
            type="button"
            onClick={() => fetchUsers(approvalTab, roleFilter, true)}
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Role Filter Row (Targetolog, Operator, Kuryer) */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-2xs">
        {[
          { id: 'all', label: 'Barcha rollar', icon: Users },
          { id: 'affiliate', label: 'Targetologlar (Reklamachi)', icon: Megaphone },
          { id: 'operator', label: 'Operatorlar', icon: Headphones },
          { id: 'courier', label: 'Kuryerlar', icon: Truck },
        ].map((rTab) => {
          const RIcon = rTab.icon;
          const active = roleFilter === rTab.id;
          return (
            <button
              key={rTab.id}
              type="button"
              onClick={() => setRoleFilter(rTab.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <RIcon className="w-3.5 h-3.5" />
              <span>{rTab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-2xs">
        {[
          {
            id: 'all',
            label: `Barchasi (${users.length})`,
          },
          {
            id: 'pending',
            label: `Tasdiqlashni kutayotganlar (${countByApproval('pending')})`,
          },
          {
            id: 'approved',
            label: `Tasdiqlanganlar (${countByApproval('approved')})`,
          },
          {
            id: 'rejected',
            label: `Rad etilganlar (${countByApproval('rejected')})`,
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
            </button>
          );
        })}
      </div>

      {users.length === 1 && users[0]?.role !== 'admin' && roleFilter === 'all' && (
        <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold space-y-1">
          <p className="font-extrabold">
            Diqqat: Backend `/api/users/` faqat 1 ta foydalanuvchini (`{users[0]?.username}`, roli: `{users[0]?.role}`) qaytardi!
          </p>
          <p>
            Django Admin (`http://localhost:8000/admin/users/user/`) da <strong>{users[0]?.username}</strong> hisobining <strong>Foydalanuvchi roli</strong> ustuni <strong>Operator</strong> va <strong>Tasdiqlash holati</strong> ustuni <strong>Tasdiqlash kutmoqda</strong> bo&apos;lib qolgan. Django Admin orqali <strong>{users[0]?.username}</strong> rolini <strong>Admin</strong> va holatini <strong>Tasdiqlangan</strong> qilib saqlang (yoki <strong>admin</strong> hisobi bilan tizimga kiring) — shunda backend barcha 22 ta foydalanuvchini yuboradi.
          </p>
        </div>
      )}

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
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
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

      {/* Users Table with all UserSerializer fields: id, username, first_name, last_name, phone_number, role, region, approval_status */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">
              Foydalanuvchilar yuklanmoqda...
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
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4">Username</th>
                  <th className="px-5 py-4">Ism va Familiya</th>
                  <th className="px-5 py-4">Telefon (phone_number)</th>
                  <th className="px-5 py-4">Rol (role)</th>
                  <th className="px-5 py-4">Hudud (region)</th>
                  <th className="px-5 py-4">Holati (approval_status)</th>
                  <th className="px-5 py-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const uid = u.id || u.pk || u.username;
                  const roleInfo = ROLE_META[u.role] || ROLE_META.operator;
                  const RoleIcon = roleInfo.icon;
                  const effStatus = getEffectiveStatus(u);
                  const stInfo = APPROVAL_META[effStatus] || APPROVAL_META.pending;
                  const StIcon = stInfo.icon;
                  const isBusy = processingId === uid;
                  const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ');

                  return (
                    <tr key={uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{u.id || uid}</td>
                      <td className="px-5 py-4 font-extrabold text-slate-900 text-sm">
                        {u.username}
                      </td>
                      <td className="px-5 py-4 text-slate-700 font-semibold">
                        {fullName || '—'}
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
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${roleInfo.badge}`}
                        >
                          <RoleIcon className="w-3.5 h-3.5" />
                          <span>{u.role || roleInfo.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {u.region ? (
                          <span className="inline-flex items-center space-x-1 text-slate-700 font-semibold">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{getRegionLabel(u.region)}</span>
                          </span>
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
                      <td className="px-5 py-4 text-right">
                        {u.role === 'admin' ? (
                          <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                            <Shield className="w-3.5 h-3.5" />
                            <span>Superadmin</span>
                          </span>
                        ) : effStatus === 'rejected' ? (
                          <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rad etilgan</span>
                          </span>
                        ) : effStatus === 'approved' ? (
                          <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Tasdiqlandi</span>
                          </span>
                        ) : (
                          <div className="inline-flex items-center space-x-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprove(u)}
                              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-xs transition cursor-pointer"
                            >
                              {isBusy ? 'Yuklanmoqda...' : '✅ Tasdiqlash'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(u)}
                              className="px-3.5 py-2 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 font-extrabold rounded-xl text-xs transition cursor-pointer"
                            >
                              {isBusy ? '...' : '❌ Rad etish'}
                            </button>
                          </div>
                        )}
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
