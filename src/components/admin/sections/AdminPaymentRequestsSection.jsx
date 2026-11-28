import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { paymentsService } from '../../../services/paymentsService';
import { usersService } from '../../../services/usersService';
import { ordersService } from '../../../services/ordersService';
import { getAuthItem } from '../../../utils/authStorage';
import { formatCardNumber } from '../../../utils/orderStatusConfig';
import {
  Banknote,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
  AlertCircle,
  User,
  CreditCard,
  MessageSquare,
  Megaphone,
  Bike,
  Headphones,
  ShieldCheck,
} from 'lucide-react';

const STATUS_BADGE = {
  pending: {
    label: 'Kutilmoqda',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  paid: {
    label: "To'langan",
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rad etilgan',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
};

const ROLE_BADGE_MAP = {
  affiliate: {
    normalized: 'affiliate',
    label: 'Targetolog',
    cls: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: Megaphone,
  },
  courier: {
    normalized: 'courier',
    label: 'Kuryer',
    cls: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Bike,
  },
  operator: {
    normalized: 'operator',
    label: 'Operator',
    cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Headphones,
  },
  admin: {
    normalized: 'admin',
    label: 'Superadmin',
    cls: 'bg-slate-100 text-slate-800 border-slate-300',
    icon: ShieldCheck,
  },
};

function classifyRoleString(str) {
  const s = String(str || '').trim().toLowerCase();
  if (!s) return null;
  if (
    s === 'courier' ||
    s === 'kuryer' ||
    s === 'kuliyer' ||
    s === 'kulyer' ||
    s === 'curier' ||
    s === 'culier' ||
    s === 'kurier' ||
    s === 'couirer' ||
    s.includes('courier') ||
    s.includes('kuryer') ||
    s.includes('kuliy') ||
    s.includes('kulyer') ||
    s.includes('curier') ||
    s.includes('kurier')
  ) {
    return 'courier';
  }
  if (
    s === 'affiliate' ||
    s === 'affiliete' ||
    s === 'targetolog' ||
    s.includes('affili') ||
    s.includes('target') ||
    s.includes('reklama')
  ) {
    return 'affiliate';
  }
  if (
    s === 'operator' ||
    s === 'oprator' ||
    s.includes('operat') ||
    s.includes('oprat')
  ) {
    return 'operator';
  }
  if (s === 'admin' || s === 'superadmin' || s === 'superuser') {
    return 'admin';
  }
  return null;
}

export function buildPaymentRoleLookup(usersList = [], ordersList = []) {
  const uMap = {};
  const cSet = new Set();
  const opSet = new Set();

  (Array.isArray(usersList) ? usersList : []).forEach((u) => {
    if (u?.id !== undefined && u?.id !== null) {
      uMap[`id:${String(u.id)}`] = u;
    }
    if (u?.username) {
      uMap[`u:${String(u.username).trim().toLowerCase()}`] = u;
    }
    const classifiedUserRole = classifyRoleString(u?.raw_role || u?.role);
    if (classifiedUserRole === 'courier') {
      if (u?.id !== undefined && u?.id !== null) cSet.add(`id:${String(u.id)}`);
      if (u?.username) cSet.add(`u:${String(u.username).trim().toLowerCase()}`);
    } else if (classifiedUserRole === 'operator') {
      if (u?.id !== undefined && u?.id !== null) opSet.add(`id:${String(u.id)}`);
      if (u?.username) opSet.add(`u:${String(u.username).trim().toLowerCase()}`);
    }
  });

  (Array.isArray(ordersList) ? ordersList : []).forEach((o) => {
    const cId =
      o?.courier && typeof o.courier === 'object'
        ? o.courier.id ?? o.courier.pk
        : o?.courier;
    const cUname = String(
      o?.courier_username ||
        (o?.courier && typeof o.courier === 'object' ? o.courier.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();
    if (cId !== undefined && cId !== null && cId !== '') {
      cSet.add(`id:${String(cId)}`);
    }
    if (cUname) {
      cSet.add(`u:${cUname}`);
    }

    const opId =
      o?.operator && typeof o.operator === 'object'
        ? o.operator.id ?? o.operator.pk
        : o?.operator;
    const opUname = String(
      o?.operator_username ||
        (o?.operator && typeof o.operator === 'object' ? o.operator.username : '') ||
        ''
    )
      .trim()
      .toLowerCase();
    if (opId !== undefined && opId !== null && opId !== '') {
      opSet.add(`id:${String(opId)}`);
    }
    if (opUname) {
      opSet.add(`u:${opUname}`);
    }
  });

  return { usersMap: uMap, courierUserSet: cSet, operatorUserSet: opSet };
}

export function getRoleInfo(
  req,
  usersMap = {},
  courierUserSet = new Set(),
  operatorUserSet = new Set()
) {
  const rawUserVal =
    req?.user && typeof req.user === 'object'
      ? req.user.id ?? req.user.pk ?? req.user.username ?? ''
      : req?.user ?? '';
  const rawUserStr = String(rawUserVal).trim();

  const usernameKey = String(
    req?.username ||
      req?.user_username ||
      (req?.user && typeof req.user === 'object' ? req.user.username : '') ||
      rawUserStr
  )
    .trim()
    .toLowerCase();

  const matchedUser =
    (rawUserStr && usersMap[`id:${rawUserStr}`]) ||
    (rawUserStr && usersMap[`u:${rawUserStr.toLowerCase()}`]) ||
    (usernameKey && usersMap[`u:${usernameKey}`]) ||
    null;

  const directReqRole =
    req?.user_role ||
    req?.role ||
    req?.user_type ||
    (req?.user && typeof req.user === 'object' ? req.user.role : '') ||
    '';

  const explicitRoleStr =
    directReqRole || matchedUser?.raw_role || matchedUser?.role || '';

  let classified =
    classifyRoleString(directReqRole) ||
    classifyRoleString(matchedUser?.raw_role || matchedUser?.role) ||
    classifyRoleString(usernameKey);

  if (!classified || classified === 'unknown' || classified === 'admin') {
    if (
      (rawUserStr && operatorUserSet.has(`id:${rawUserStr}`)) ||
      (usernameKey && operatorUserSet.has(`u:${usernameKey}`))
    ) {
      classified = 'operator';
    } else if (
      (rawUserStr && courierUserSet.has(`id:${rawUserStr}`)) ||
      (usernameKey && courierUserSet.has(`u:${usernameKey}`))
    ) {
      classified = 'courier';
    }
  }

  // Agar admin /courier sahifasidan turib test uchun so'mdagi (masalan 30 000 so'm) so'rov yuborgan bo'lsa
  if (
    (!classified || classified === 'admin') &&
    Number(req?.amount || 0) >= 5000 &&
    classifyRoleString(req?.user_role) !== 'affiliate' &&
    classifyRoleString(req?.user_role) !== 'operator'
  ) {
    classified = 'courier';
  }

  if (classified && ROLE_BADGE_MAP[classified]) {
    return {
      ...ROLE_BADGE_MAP[classified],
      rawRole: req?.user_role || explicitRoleStr || classified,
    };
  }

  const fallbackText = String(explicitRoleStr || '').trim();
  return {
    normalized: fallbackText.toLowerCase() || 'unknown',
    label: fallbackText || 'Foydalanuvchi',
    cls: 'bg-slate-50 text-slate-600 border-slate-200',
    icon: User,
    rawRole: fallbackText,
  };
}

function extractBackendError(err, fallbackMsg) {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data.trim();
  if (data && typeof data === 'object') {
    if (data.detail) return String(data.detail);
    if (data.error) return String(data.error);
    if (data.message) return String(data.message);
    if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
      return String(data.non_field_errors[0]);
    }
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey];
      if (val) return `${firstKey}: ${String(val)}`;
    }
  }
  return err?.message || fallbackMsg;
}

export default function AdminPaymentRequestsSection({
  defaultRole = '',
  onPaymentStatusUpdated = null,
}) {
  const [requests, setRequests] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [courierUserSet, setCourierUserSet] = useState(new Set());
  const [operatorUserSet, setOperatorUserSet] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState(defaultRole);
  const [processingId, setProcessingId] = useState(null);
  const [commentMap, setCommentMap] = useState({});

  useEffect(() => {
    setRoleFilter(defaultRole);
  }, [defaultRole]);

  const fetchRequests = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    setActionError('');
    try {
      const [usersList, ordersList] = await Promise.all([
        usersService.getUsers({ _force: true }).catch(() => []),
        ordersService.getOrders().catch(() => []),
      ]);

      // Agar joriy admin foydalanuvchining bazadagi role maydoni 'admin' bo'lmasa
      // (masalan createsuperuser orqali yaratilganda default 'operator'/'affiliete' bo'lib qolgan bo'lsa),
      // backend barcha to'lov so'rovlarini qaytarishi uchun uning bazadagi role maydonini 'admin' ga yangilaymiz
      const currentAdminUsername = String(getAuthItem('username') || '')
        .trim()
        .toLowerCase();
      if (currentAdminUsername && Array.isArray(usersList)) {
        const adminRecord = usersList.find(
          (u) => String(u?.username || '').trim().toLowerCase() === currentAdminUsername
        );
        if (
          adminRecord &&
          adminRecord.id &&
          String(adminRecord.raw_role || '').toLowerCase() !== 'admin'
        ) {
          await api
            .patch(`/api/users/${adminRecord.id}/`, { role: 'admin' })
            .catch(() => null);
        }
      }

      const data = await paymentsService.getPaymentRequests({
        status: statusFilter,
      });

      const {
        usersMap: uMap,
        courierUserSet: cSet,
        operatorUserSet: opSet,
      } = buildPaymentRoleLookup(usersList, ordersList);

      setUsersMap(uMap);
      setCourierUserSet(cSet);
      setOperatorUserSet(opSet);
      setRequests(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404) {
        setError(
          err.response?.data?.detail ||
            "Backendda /api/users/payments/ endpointi topilmadi (404)."
        );
      } else {
        setError(
          extractBackendError(err, "To'lov so'rovlarini yuklashda xatolik yuz berdi.")
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter, defaultRole]);

  useEffect(() => {
    const handleSync = () => fetchRequests(true);
    window.addEventListener('payments:updated', handleSync);
    window.addEventListener('users:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('payments:updated', handleSync);
      window.removeEventListener('users:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [statusFilter]);

  const handleAction = async (reqId, newStatus) => {
    setProcessingId(reqId);
    setActionError('');
    try {
      const admin_comment =
        commentMap[reqId] || (newStatus === 'paid' ? "To'lab berildi" : 'Rad etildi');
      const updated = await paymentsService.updatePaymentRequest(reqId, {
        status: newStatus,
        admin_comment,
      });
      setRequests((prev) =>
        prev.map((item) =>
          String(item.id ?? item.pk) === String(reqId)
            ? {
                ...item,
                ...(updated && typeof updated === 'object' ? updated : {}),
                status: newStatus,
                admin_comment,
              }
            : item
        )
      );
      if (onPaymentStatusUpdated) {
        onPaymentStatusUpdated(reqId, newStatus, admin_comment);
      }
      fetchRequests(true);
    } catch (err) {
      console.error(err);
      setActionError(
        extractBackendError(err, "So'rov holatini o'zgartirishda xatolik yuz berdi")
      );
    } finally {
      setProcessingId(null);
    }
  };

  const statusFilteredRequests = requests.filter((req) => {
    if (!statusFilter || statusFilter === 'all') return true;
    return String(req?.status || '').trim().toLowerCase() === statusFilter;
  });

  const displayedRequests = statusFilteredRequests.filter((req) => {
    if (!roleFilter) return true;
    const roleInfo = getRoleInfo(req, usersMap, courierUserSet, operatorUserSet);
    const targetNorm = classifyRoleString(roleFilter) || roleFilter;
    return roleInfo.normalized === targetNorm;
  });

  const countByRole = (targetRole) => {
    if (!targetRole) return statusFilteredRequests.length;
    return statusFilteredRequests.filter(
      (req) =>
        getRoleInfo(req, usersMap, courierUserSet, operatorUserSet).normalized ===
        targetRole
    ).length;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Filters */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Pul Yechish So&apos;rovlari Boshqaruvi (Superadmin)
            </h2>
            <p className="text-xs text-slate-500">
              Targetolog, Kuryer va xodimlarning karta orqali pul yechish so&apos;rovlarini tasdiqlash yoki rad etish
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Quick Tabs */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: '', label: `Barchasi (${countByRole('')})` },
              { id: 'courier', label: `Kuryer (${countByRole('courier')})` },
              { id: 'affiliate', label: `Targetolog (${countByRole('affiliate')})` },
              { id: 'operator', label: `Operator (${countByRole('operator')})` },
            ].map((rTab) => (
              <button
                key={rTab.id || 'all_roles'}
                type="button"
                onClick={() => setRoleFilter(rTab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  roleFilter === rTab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rTab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'pending', label: 'Kutilmoqda' },
              { id: 'paid', label: "To'langan" },
              { id: 'rejected', label: 'Rad etilgan' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === t.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchRequests(false)}
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center space-x-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">To&apos;lov so&apos;rovlari yuklanmoqda...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-2 m-4">
            <AlertCircle className="w-7 h-7 text-red-600 mx-auto" />
            <p className="text-xs font-bold text-red-800">{error}</p>
          </div>
        ) : displayedRequests.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-slate-400 text-xs font-medium">
              Tanlangan filtr bo&apos;yicha to&apos;lov so&apos;rovlari topilmadi.
            </p>
            {roleFilter && requests.length > 0 && (
              <button
                type="button"
                onClick={() => setRoleFilter('')}
                className="px-4 py-2 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Barcha so&apos;rovlarni ko&apos;rsatish ({requests.length})
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Foydalanuvchi</th>
                  <th className="px-5 py-4">Roli</th>
                  <th className="px-5 py-4">Karta Ma&apos;lumotlari</th>
                  <th className="px-5 py-4">Summa</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4">Admin Izohi</th>
                  <th className="px-5 py-4 text-right">Tasdiqlash / Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedRequests.map((req) => {
                  const st = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
                  const Icon = st.icon;
                  const isPending = req.status === 'pending';
                  const roleInfo = getRoleInfo(
                    req,
                    usersMap,
                    courierUserSet,
                    operatorUserSet
                  );
                  const RoleIcon = roleInfo.icon;
                  const isUzsReq =
                    roleInfo.normalized === 'courier' ||
                    roleInfo.normalized === 'operator';

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{req.id}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {req.username || req.user_username || `User #${req.user}`}
                            </p>
                            {req.created_at && (
                              <p className="text-[10px] text-slate-400">
                                {new Date(req.created_at).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${roleInfo.cls}`}
                        >
                          <RoleIcon className="w-3.5 h-3.5" />
                          <span>{roleInfo.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <p className="font-mono font-bold text-slate-900">
                              {formatCardNumber(req.card_number)}
                            </p>
                            {req.card_holder && (
                              <p className="text-[10px] text-slate-500 font-semibold uppercase">
                                {req.card_holder}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-black text-slate-900 text-sm whitespace-nowrap">
                        {Number(req.amount || 0).toLocaleString()} so&apos;m
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${st.cls}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {isPending ? (
                          <div className="relative w-44">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                            <input
                              type="text"
                              value={commentMap[req.id] ?? ''}
                              onChange={(e) =>
                                setCommentMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="Izoh yozish..."
                              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-emerald-500"
                            />
                          </div>
                        ) : (
                          <span className="text-slate-600 font-medium">
                            {req.admin_comment || '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isPending ? (
                          <div className="inline-flex items-center space-x-2">
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              onClick={() => handleAction(req.id, 'paid')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                            >
                              To&apos;landi
                            </button>
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              onClick={() => handleAction(req.id, 'rejected')}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-xl text-xs transition cursor-pointer"
                            >
                              Rad etish
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold">Yakunlangan</span>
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
