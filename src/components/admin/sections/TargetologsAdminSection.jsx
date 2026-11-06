import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Search,
  CheckCircle,
  Clock,
  XCircle,
  Phone,
  Share2,
  Eye,
  FileText,
} from 'lucide-react';
import UsersApprovalAdminSection from './UsersApprovalAdminSection';
import StreamsAdminSection from './StreamsAdminSection';
import { getRegionLabel, usersService } from '../../../services/usersService';
import { productsService } from '../../../services/productsService';

function getActiveAffiliateUsername() {
  try {
    const raw = localStorage.getItem('lider_crm_role_sessions');
    if (!raw) return null;
    const map = JSON.parse(raw);
    const uname = map?.affiliate?.username;
    return uname ? String(uname).trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export default function TargetologsAdminSection({
  orders = [],
  onSelectOrder,
  onSelectProduct,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [registeredAffiliates, setRegisteredAffiliates] = useState([]);
  const [streams, setStreams] = useState([]);

  useEffect(() => {
    let mounted = true;
    const loadData = () => {
      Promise.all([
        usersService.getUsers({ role: 'affiliate' }).catch(() => []),
        productsService.getStreams({ all: true }).catch(() => []),
      ]).then(([userList, streamList]) => {
        if (!mounted) return;
        setRegisteredAffiliates(Array.isArray(userList) ? userList : []);
        setStreams(
          Array.isArray(streamList) ? streamList : streamList?.results || []
        );
      });
    };

    loadData();
    const handleStorage = (e) => {
      if (
        !e ||
        e.key === 'lider_crm_sync_signal' ||
        e.key === 'lider_crm_order_overrides' ||
        e.key === 'lider_crm_users_sync'
      ) {
        loadData();
      }
    };
    window.addEventListener('users:updated', loadData);
    window.addEventListener('streams:updated', loadData);
    window.addEventListener('orders:updated', loadData);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', loadData);
    return () => {
      mounted = false;
      window.removeEventListener('users:updated', loadData);
      window.removeEventListener('streams:updated', loadData);
      window.removeEventListener('orders:updated', loadData);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', loadData);
    };
  }, []);

  const targetologsMap = {};

  registeredAffiliates.forEach((u) => {
    const key = (u.username || String(u.id)).toLowerCase();
    if (!key) return;
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ');
    targetologsMap[key] = {
      id: u.id || key,
      username: u.username || `Targetolog #${u.id}`,
      fullName: fullName || u.username || `Targetolog #${u.id}`,
      phone: u.phone_number || u.phone || '',
      region: getRegionLabel(u.region || 'tashkent_sh'),
      approvalStatus:
        u.approval_status || (u.is_active === false ? 'pending' : 'approved'),
      streamsCount: 0,
      viewsCount: 0,
      ordersCount: 0,
      deliveredCount: 0,
      earnedBonus: 0,
    };
  });

  // Har bir oqim bo'yicha buyurtmalar sonini oldindan hisoblaymiz
  const ordersByStreamId = {};
  orders.forEach((o) => {
    const sid =
      o?.stream && typeof o.stream === 'object'
        ? o.stream.id ?? o.stream.pk
        : o?.stream;
    if (sid !== undefined && sid !== null && sid !== '') {
      const k = String(sid);
      ordersByStreamId[k] = (ordersByStreamId[k] || 0) + 1;
    }
  });

  const activeAffKey = getActiveAffiliateUsername();
  const getPreferredFallbackKey = () => {
    if (activeAffKey && targetologsMap[activeAffKey]) {
      return activeAffKey;
    }
    const approvedEntry = Object.entries(targetologsMap).find(
      ([, val]) => val.approvalStatus === 'approved'
    );
    if (approvedEntry) return approvedEntry[0];
    return Object.keys(targetologsMap)[0] || null;
  };

  // Streamlardan targetolog ma'lumotlarini boyitish
  const streamToAffiliateKey = {};
  streams.forEach((s) => {
    const ownerUsername =
      s.affiliate_username ||
      s.owner_username ||
      s.user_username ||
      s.username ||
      null;
    const ownerId = s.owner || s.user || s.affiliate || null;

    let matchedKey = null;
    if (ownerUsername) {
      const lower = String(ownerUsername).trim().toLowerCase();
      if (targetologsMap[lower]) {
        matchedKey = lower;
      } else if (
        lower !== 'admin' &&
        lower !== 'superadmin' &&
        lower !== 'superuser' &&
        lower !== 'targetolog' &&
        !lower.startsWith('ismat')
      ) {
        targetologsMap[lower] = {
          id: ownerId || s.id,
          username: ownerUsername,
          fullName: ownerUsername,
          phone: '',
          region: 'Toshkent shahri',
          approvalStatus: 'approved',
          streamsCount: 0,
          viewsCount: 0,
          ordersCount: 0,
          deliveredCount: 0,
          earnedBonus: 0,
        };
        matchedKey = lower;
      }
    } else if (ownerId) {
      const found = Object.entries(targetologsMap).find(
        ([, val]) => String(val.id) === String(ownerId)
      );
      if (found) matchedKey = found[0];
    }

    if (!matchedKey) {
      matchedKey = getPreferredFallbackKey();
    }

    const sid = s.id ?? s.pk;
    const streamOrders = sid ? ordersByStreamId[String(sid)] || 0 : 0;
    const effectiveStreamViews = Math.max(
      Number(s.views ?? s.visits_count ?? 0),
      Number(s.orders_count || 0),
      streamOrders
    );

    if (matchedKey && targetologsMap[matchedKey]) {
      targetologsMap[matchedKey].streamsCount += 1;
      targetologsMap[matchedKey].viewsCount += effectiveStreamViews;
      if (sid) {
        streamToAffiliateKey[String(sid)] = matchedKey;
      }
    }
  });

  // Buyurtmalardagi oqimlar bo'yicha hisoblash
  orders.forEach((o) => {
    if (!o.stream && !o.stream_name && !o.affiliate_username) return;
    let key = null;
    if (
      o.affiliate_username &&
      !['admin', 'superadmin', 'superuser', 'targetolog'].includes(
        String(o.affiliate_username).trim().toLowerCase()
      )
    ) {
      const lowerAff = String(o.affiliate_username).trim().toLowerCase();
      if (targetologsMap[lowerAff]) {
        key = lowerAff;
      }
    }
    if (!key && o.stream && streamToAffiliateKey[String(o.stream)]) {
      key = streamToAffiliateKey[String(o.stream)];
    }
    if (!key) {
      key = getPreferredFallbackKey();
    }

    if (key && targetologsMap[key]) {
      targetologsMap[key].ordersCount += 1;
      if (targetologsMap[key].viewsCount < targetologsMap[key].ordersCount) {
        targetologsMap[key].viewsCount = targetologsMap[key].ordersCount;
      }
      const st = String(o.status || '').trim().toLowerCase();
      if (st === 'delivered' || st === 'archived') {
        targetologsMap[key].deliveredCount += 1;
        const bonus =
          parseFloat(o.edvirtiser_share) ||
          Math.round((parseFloat(o.price) || 0) * 0.15);
        targetologsMap[key].earnedBonus += bonus;
      }
    }
  });

  const targetologsList = Object.values(targetologsMap).filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      t.username.toLowerCase().includes(q) ||
      t.fullName.toLowerCase().includes(q) ||
      t.phone.toLowerCase().includes(q) ||
      String(t.id).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <UsersApprovalAdminSection
        defaultRole="affiliate"
        title="Targetologlar Ro'yxati va Yangi Targetologlarni Tasdiqlash"
        subtitle="Yangi ro'yxatdan o'tgan targetologlarni (reklamachilarni) tasdiqlash (Approve) yoki rad etish (Reject)"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/20">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Targetologlar (Reklamachilar) va Oqimlar Statistikasi
            </h2>
            <p className="text-xs text-slate-500">
              Tizimdagi targetologlar, ularning oqimlari va olib kelgan buyurtmalari ko&apos;rsatkichi
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Targetolog qidirish..."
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
                <th className="px-5 py-4">Targetolog</th>
                <th className="px-5 py-4">Telefon</th>
                <th className="px-5 py-4">Holati</th>
                <th className="px-5 py-4">Oqimlar</th>
                <th className="px-5 py-4">Ko&apos;rishlar</th>
                <th className="px-5 py-4">Buyurtmalar</th>
                <th className="px-5 py-4">Topshirilgan</th>
                <th className="px-5 py-4">Bonus ($)</th>
                <th className="px-5 py-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {targetologsList.map((t) => {
                const st = t.approvalStatus;
                return (
                  <tr key={t.username} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 font-extrabold text-slate-900">#{t.id}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center font-bold">
                          <Megaphone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{t.username}</p>
                          <p className="text-[11px] text-slate-500">
                            {t.fullName} • {t.region}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {t.phone ? (
                        <a
                          href={`tel:${t.phone}`}
                          className="inline-flex items-center space-x-1 text-emerald-600 hover:underline font-bold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{t.phone}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {st === 'approved' ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Faol</span>
                        </span>
                      ) : st === 'rejected' ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-bold border border-red-200">
                          <XCircle className="w-3 h-3 text-red-600" />
                          <span>Rad etilgan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>Kutmoqda</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 font-bold text-[11px]">
                        <Share2 className="w-3 h-3" />
                        <span>{t.streamsCount} ta</span>
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center space-x-1 font-bold text-blue-600">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t.viewsCount}</span>
                      </span>
                    </td>
                    <td className="px-5 py-4 font-extrabold text-slate-800">
                      {t.ordersCount} ta
                    </td>
                    <td className="px-5 py-4 font-extrabold text-emerald-600">
                      {t.deliveredCount} ta
                    </td>
                    <td className="px-5 py-4 font-black text-slate-900">
                      ${t.earnedBonus.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center space-x-2">
                        {st === 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              usersService
                                .approveUser({
                                  id: t.id,
                                  username: t.username,
                                  role: 'affiliate',
                                })
                                .then(() =>
                                  usersService
                                    .getUsers({ role: 'affiliate', _force: true })
                                    .then((list) =>
                                      setRegisteredAffiliates(Array.isArray(list) ? list : [])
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

      {/* Targeting Oqimlarini Yaratish va Boshqarish */}
      <StreamsAdminSection
        onSelectProduct={onSelectProduct}
        affiliatesList={targetologsList}
      />
    </div>
  );
}
