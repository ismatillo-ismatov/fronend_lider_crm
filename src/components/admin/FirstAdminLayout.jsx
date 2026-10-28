import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getRouteForRole, normalizeRole } from '../../services/authService';
import AdminSidebar from './AdminSidebar';
import { ADMIN_MENU_ITEMS } from '../../utils/adminMenus';
import AdminTopNavbar from './AdminTopNavbar';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import CouriersAdminSection from './sections/CouriersAdminSection';
import ProductsAdminSection from './sections/ProductsAdminSection';
import CategoriesAdminSection from './sections/CategoriesAdminSection';
import AdminPaymentRequestsSection from './sections/AdminPaymentRequestsSection';
import UsersApprovalAdminSection from './sections/UsersApprovalAdminSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';
import { ordersService } from '../../services/ordersService';

export default function FirstAdminLayout({ onGoToStore, onSelectProduct, onGoToDashboard }) {
  const { isAuthenticated, user } = useAuth();
  const [activeMenu, setActiveMenu] = useState('orders');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);

  const userRole = isAuthenticated
    ? normalizeRole(user?.role, user?.username) || 'operator'
    : null;
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (isAuthenticated && !isAdmin && typeof window !== 'undefined') {
      const target = getRouteForRole(userRole, user?.username);
      window.history.replaceState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [isAuthenticated, isAdmin, userRole, user?.username]);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      Promise.all([
        ordersService.getOrders().catch(() => []),
        ordersService.getDashboardStats().catch(() => null),
      ]).then(([ordersData, dashData]) => {
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        if (dashData) setDashboardData(dashData);
      });
    }
  }, [isAuthenticated, isAdmin, activeMenu]);

  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  if (!isAdmin) {
    return null;
  }

  const activeItem = ADMIN_MENU_ITEMS.find((m) => m.id === activeMenu);
  const activeTitle = activeItem ? activeItem.label : 'Buyurtmalar';

  const dashStats = dashboardData?.statistics || {};
  const finances = dashboardData?.finances || null;

  const stats = {
    ordersCount: dashStats.total_orders ?? orders.length,
    returnedCount: dashStats.returned_orders ?? orders.filter((o) => o.status === 'returned').length,
    courierPackagesCount: (dashStats.ready_orders || 0) + (dashStats.deliveriting_orders || 0),
    newOrdersCount: dashStats.new_orders,
    readyCount: dashStats.ready_orders,
    deliveringCount: dashStats.deliveriting_orders ?? dashStats.delivering_orders,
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeMenu === 'users' && (
            <UsersApprovalAdminSection
              defaultRole="all"
              title="Foydalanuvchilar va Tasdiqlash Markazi"
              subtitle="Yangi ro'yxatdan o'tgan Targetolog, Operator va Kuryerlarni tasdiqlash yoki rad etish"
            />
          )}

          {activeMenu === 'operators' && (
            <UsersApprovalAdminSection
              defaultRole="operator"
              title="Operatorlar va Yangi So'rovlarni Tasdiqlash"
              subtitle="Call-center operatorlarini tasdiqlash (Approve) yoki rad etish (Reject)"
            />
          )}

          {activeMenu === 'couriers' && (
            <CouriersAdminSection
              orders={orders}
              onSelectOrder={() => setActiveMenu('orders')}
            />
          )}

          {activeMenu === 'orders' && (
            <CrmDashboard initialTab="all" />
          )}

          {activeMenu === 'returned_orders' && (
            <CrmDashboard initialTab="returned" />
          )}

          {activeMenu === 'payment_admin' && (
            <AdminPaymentRequestsSection defaultRole="" />
          )}

          {activeMenu === 'payment_operator' && (
            <AdminPaymentRequestsSection defaultRole="operator" />
          )}

          {activeMenu === 'products' && (
            <ProductsAdminSection
              onSelectProduct={(id) => onSelectProduct && onSelectProduct(id)}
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
            'operators',
            'couriers',
            'orders',
            'returned_orders',
            'payment_admin',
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
