import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import LiderShopSidebar from './LiderShopSidebar';
import { LIDERSHOP_MENU_ITEMS } from '../../utils/adminMenus';
import LiderShopHeader from './LiderShopHeader';
import LiderShopDashboard from './LiderShopDashboard';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import ProductsAdminSection from './sections/ProductsAdminSection';
import CategoriesAdminSection from './sections/CategoriesAdminSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';
import { ordersService } from '../../services/ordersService';

export default function AdminLayout({ onGoToStore, onSelectProduct }) {
  const { isAuthenticated } = useAuth();
  const [activeMenu, setActiveMenu] = useState('dashboard'); // Starts on the Dashboard!
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');

  useEffect(() => {
    if (isAuthenticated) {
      ordersService.getOrders()
        .then((data) => setOrders(Array.isArray(data) ? data : []))
        .catch((err) => console.error('Orders fetch error in admin:', err));
    }
  }, [isAuthenticated, activeMenu]);

  // If user is not authenticated, show Admin Login
  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  const activeItem = LIDERSHOP_MENU_ITEMS.find((m) => m.id === activeMenu);
  const activeTitle = activeItem ? activeItem.label : 'Dashboard';

  const handleTileSelect = (statusId) => {
    let tab = 'all';
    if (statusId === 'new') tab = 'new';
    else if (statusId === 'delivering') tab = 'delivering';
    else if (statusId === 'archived') tab = 'archived';
    else if (statusId === 'returned') tab = 'returned';
    else if (statusId === 'ready') tab = 'ready';
    else if (statusId === 'hold') tab = 'hold';

    setSelectedStatusFilter(tab);
    setActiveMenu('orders');
  };

  return (
    <div className="min-h-screen bg-[#0a0e17] text-[#c3cdd7] flex">
      {/* Exact dark Sidebar matching the user's uploaded screenshot */}
      <LiderShopSidebar
        activeMenu={activeMenu}
        setActiveMenu={(menu) => {
          if (menu === 'orders' || menu === 'new_orders') {
            setSelectedStatusFilter(menu === 'new_orders' ? 'new' : 'all');
          }
          setActiveMenu(menu);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Container */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <LiderShopHeader
          title={activeTitle}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onGoToStore={onGoToStore}
        />

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* 1. Main Dashboard View matching the exact screenshot */}
          {activeMenu === 'dashboard' && (
            <LiderShopDashboard onSelectStatus={handleTileSelect} />
          )}

          {/* 2. Orders View (when clicking orders, new orders or tiles) */}
          {(activeMenu === 'orders' || activeMenu === 'new_orders') && (
            <CrmDashboard initialTab={selectedStatusFilter} />
          )}

          {/* 3. Offers / Products View */}
          {activeMenu === 'offers' && (
            <ProductsAdminSection
              onSelectProduct={(id) => onSelectProduct && onSelectProduct(id)}
            />
          )}

          {/* 4. Statistics / History View */}
          {activeMenu === 'statistics' && (
            <GlobalAuditHistory />
          )}

          {/* 5. API Documentation */}
          {activeMenu === 'api_docs' && (
            <div className="bg-[#141d2b] border border-[#1d293d] rounded-2xl p-8 text-center space-y-4">
              <h2 className="text-xl font-bold text-white">Swagger API Hujjatlari</h2>
              <p className="text-xs text-[#8e9aa8]">
                Lider CRM backend tizimining jonli API test interfeysi
              </p>
              <a
                href="http://localhost:8000/swagger"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-lg transition"
              >
                <span>Swagger UI ni ochish</span>
              </a>
            </div>
          )}

          {/* 6. Other Modules (Streams, Payment, Balance history, Contest) */}
          {![
            'dashboard',
            'orders',
            'new_orders',
            'offers',
            'statistics',
            'api_docs',
          ].includes(activeMenu) && (
            <GenericAdminSection sectionId={activeMenu} />
          )}
        </main>
      </div>
    </div>
  );
}
