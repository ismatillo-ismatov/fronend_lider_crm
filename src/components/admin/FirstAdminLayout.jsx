import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import AdminSidebar, { ADMIN_MENU_ITEMS } from './AdminSidebar';
import AdminTopNavbar from './AdminTopNavbar';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import CouriersAdminSection from './sections/CouriersAdminSection';
import ProductsAdminSection from './sections/ProductsAdminSection';
import CategoriesAdminSection from './sections/CategoriesAdminSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';
import { ordersService } from '../../services/ordersService';

export default function FirstAdminLayout({ onGoToStore, onSelectProduct, onGoToDashboard }) {
  const { isAuthenticated } = useAuth();
  const [activeMenu, setActiveMenu] = useState('couriers'); // Default to 'couriers' exactly as in 1st screenshot!
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      Promise.all([
        ordersService.getOrders().catch(() => []),
        ordersService.getDashboardStats().catch(() => null),
      ]).then(([ordersData, dashData]) => {
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        if (dashData) setDashboardData(dashData);
      });
    }
  }, [isAuthenticated, activeMenu]);

  // If user is not authenticated, show Admin Login
  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  const activeItem = ADMIN_MENU_ITEMS.find((m) => m.id === activeMenu);
  const activeTitle = activeItem ? activeItem.label : 'Kuryerlar';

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
    <div className="min-h-screen bg-[#ecf0f5] flex">
      {/* 1st Admin Dark Sidebar matching 1st screenshot */}
      <AdminSidebar
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        stats={stats}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar */}
        <AdminTopNavbar
          activeTitle={activeTitle}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onGoToStore={onGoToStore}
          finances={finances}
        />

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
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
            'couriers',
            'orders',
            'returned_orders',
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
