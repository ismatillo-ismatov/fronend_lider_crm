import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../services/authService';
import AdminSidebar from './AdminSidebar';
import { ADMIN_MENU_ITEMS } from '../../utils/adminMenus';
import AdminTopNavbar from './AdminTopNavbar';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import CouriersAdminSection from './sections/CouriersAdminSection';
import CourierPackagesAdminSection from './sections/CourierPackagesAdminSection';
import OperatorsAdminSection from './sections/OperatorsAdminSection';
import TargetologsAdminSection from './sections/TargetologsAdminSection';
import ProductsAdminSection from './sections/ProductsAdminSection';
import CategoriesAdminSection from './sections/CategoriesAdminSection';
import AdminPaymentRequestsSection, {
  buildPaymentRoleLookup,
  getRoleInfo,
} from './sections/AdminPaymentRequestsSection';
import UsersApprovalAdminSection from './sections/UsersApprovalAdminSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';
import { ordersService } from '../../services/ordersService';
import { usersService } from '../../services/usersService';
import { paymentsService } from '../../services/paymentsService';

export default function FirstAdminLayout({ onGoToStore, onSelectProduct, onGoToDashboard }) {
  const { isAuthenticated, user } = useAuth();
  const [activeMenu, setActiveMenu] = useState('users');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [paymentsList, setPaymentsList] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [adminError, setAdminError] = useState('');

  const userRole = isAuthenticated
    ? normalizeRole(user?.role, user?.username) || 'operator'
    : null;
  const isAdmin = userRole === 'admin';

  const refreshAdminData = () => {
    if (isAuthenticated && isAdmin) {
      setAdminError('');
      ordersService
        .getOrders()
        .then((ordersData) => {
          setOrders(Array.isArray(ordersData) ? ordersData : []);
        })
        .catch((err) => {
          const msg =
            err.response?.data?.detail ||
            err.message ||
            "Buyurtmalarni backenddan yuklashda xatolik yuz berdi.";
          setAdminError(msg);
        });
      usersService
        .getUsers()
        .then((uData) => {
          setUsersList(Array.isArray(uData) ? uData : []);
        })
        .catch((err) => {
          const msg =
            err.response?.data?.detail ||
            err.message ||
            "Foydalanuvchilarni backenddan yuklashda xatolik yuz berdi.";
          setAdminError(msg);
        });
      paymentsService
        .getPaymentRequests()
        .then((pData) => {
          setPaymentsList(Array.isArray(pData) ? pData : []);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    refreshAdminData();
  }, [isAuthenticated, isAdmin, activeMenu, user?.username]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return undefined;
    const handleSync = () => refreshAdminData();
    window.addEventListener('orders:updated', handleSync);
    window.addEventListener('users:updated', handleSync);
    window.addEventListener('payments:updated', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('orders:updated', handleSync);
      window.removeEventListener('users:updated', handleSync);
      window.removeEventListener('payments:updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [isAuthenticated, isAdmin]);

  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  if (!isAdmin) {
    return null;
  }

  const activeItem = ADMIN_MENU_ITEMS.find((m) => m.id === activeMenu);
  const activeTitle = activeItem ? activeItem.label : 'Buyurtmalar';

  const countByStatus = (st) =>
    orders.filter((o) => String(o.status || '').trim().toLowerCase() === st).length;

  const deliveredBalance = orders
    .filter((o) => {
      const st = String(o.status || '').trim().toLowerCase();
      return st === 'delivered' || st === 'archived';
    })
    .reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0);

  const holdBalance = orders
    .filter((o) => {
      const st = String(o.status || '').trim().toLowerCase();
      return ['new', 'accepted', 'ready', 'delivering', 'later', 'hold', 'calback', 'callback'].includes(st);
    })
    .reduce((sum, o) => sum + (parseFloat(o.price) || 0), 0);

  const finances = {
    ...(dashboardData?.finances || {}),
    main_balance: deliveredBalance,
    main_balances: deliveredBalance,
    hold_balance: holdBalance,
  };

  const courierPackagesTotal = orders.filter((o) => {
    const st = String(o.status || '').trim().toLowerCase();
    return (
      ['ready', 'delivering', 'later', 'delivered', 'archived', 'returned'].includes(st) ||
      Boolean(o.courier) ||
      Boolean(o.courier_username)
    );
  }).length;

  const { usersMap, courierUserSet, operatorUserSet } = buildPaymentRoleLookup(
    usersList,
    orders
  );

  const pendingPaymentsList = paymentsList.filter(
    (req) => String(req?.status || '').trim().toLowerCase() === 'pending'
  );

  const affiliatePaymentsCount = pendingPaymentsList.filter(
    (req) =>
      getRoleInfo(req, usersMap, courierUserSet, operatorUserSet).normalized ===
      'affiliate'
  ).length;

  const courierPaymentsCount = pendingPaymentsList.filter(
    (req) =>
      getRoleInfo(req, usersMap, courierUserSet, operatorUserSet).normalized ===
      'courier'
  ).length;

  const operatorPaymentsCount = pendingPaymentsList.filter(
    (req) =>
      getRoleInfo(req, usersMap, courierUserSet, operatorUserSet).normalized ===
      'operator'
  ).length;

  const handlePaymentStatusUpdated = (reqId, newStatus, adminComment) => {
    setPaymentsList((prev) =>
      prev.map((req) =>
        String(req.id ?? req.pk) === String(reqId)
          ? { ...req, status: newStatus, admin_comment: adminComment }
          : req
      )
    );
  };

  const stats = {
    usersCount: usersList.length,
    ordersCount: orders.length,
    returnedCount: countByStatus('returned'),
    courierPackagesCount: courierPackagesTotal || orders.length,
    paymentsCount: pendingPaymentsList.length,
    affiliatePaymentsCount,
    courierPaymentsCount,
    operatorPaymentsCount,
    newOrdersCount: countByStatus('new'),
    readyCount: countByStatus('ready'),
    deliveringCount: countByStatus('delivering'),
  };

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex">
      <AdminSidebar
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        stats={stats}
      />

      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <AdminTopNavbar
          activeTitle={activeTitle}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onGoToStore={onGoToStore}
          onGoToDashboard={onGoToDashboard}
          finances={finances}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4">
          {adminError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold">
              {adminError}
            </div>
          )}
          {activeMenu === 'users' && (
            <UsersApprovalAdminSection
              defaultRole="all"
              title="Foydalanuvchilar va Tasdiqlash Markazi"
              subtitle="Yangi ro'yxatdan o'tgan Targetolog, Operator va Kuryerlarni tasdiqlash yoki rad etish"
            />
          )}

          {activeMenu === 'targetologs' && (
            <TargetologsAdminSection
              orders={orders}
              onSelectOrder={() => setActiveMenu('orders')}
              onSelectProduct={(id, streamId) => onSelectProduct && onSelectProduct(id, streamId)}
            />
          )}

          {(activeMenu === 'operators' || activeMenu === 'efficiency') && (
            <OperatorsAdminSection
              orders={orders}
              onSelectOrder={() => setActiveMenu('orders')}
            />
          )}

          {activeMenu === 'couriers' && (
            <CouriersAdminSection
              orders={orders}
              onSelectOrder={() => setActiveMenu('courier_packages')}
            />
          )}

          {activeMenu === 'courier_packages' && (
            <CourierPackagesAdminSection orders={orders} />
          )}

          {activeMenu === 'orders' && (
            <CrmDashboard initialTab="all" />
          )}

          {activeMenu === 'returned_orders' && (
            <CrmDashboard initialTab="returned" />
          )}

          {activeMenu === 'payment_admin' && (
            <AdminPaymentRequestsSection
              defaultRole=""
              onPaymentStatusUpdated={handlePaymentStatusUpdated}
            />
          )}

          {activeMenu === 'payment_affiliate' && (
            <AdminPaymentRequestsSection
              defaultRole="affiliate"
              onPaymentStatusUpdated={handlePaymentStatusUpdated}
            />
          )}

          {activeMenu === 'payment_courier' && (
            <AdminPaymentRequestsSection
              defaultRole="courier"
              onPaymentStatusUpdated={handlePaymentStatusUpdated}
            />
          )}

          {activeMenu === 'payment_operator' && (
            <AdminPaymentRequestsSection
              defaultRole="operator"
              onPaymentStatusUpdated={handlePaymentStatusUpdated}
            />
          )}

          {activeMenu === 'products' && (
            <ProductsAdminSection
              onSelectProduct={(id, streamId) => onSelectProduct && onSelectProduct(id, streamId)}
            />
          )}

          {activeMenu === 'categories' && (
            <CategoriesAdminSection />
          )}

          {activeMenu === 'order_history' && (
            <GlobalAuditHistory />
          )}

          {![
            'users',
            'targetologs',
            'operators',
            'efficiency',
            'couriers',
            'courier_packages',
            'orders',
            'returned_orders',
            'payment_admin',
            'payment_affiliate',
            'payment_courier',
            'payment_operator',
            'products',
            'categories',
            'order_history',
          ].includes(activeMenu) && (
            <GenericAdminSection sectionId={activeMenu} />
          )}
        </main>
      </div>
    </div>
  );
}
