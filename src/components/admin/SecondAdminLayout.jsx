import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import LiderShopSidebar, { LIDERSHOP_MENU_ITEMS } from './LiderShopSidebar';
import LiderShopHeader from './LiderShopHeader';
import LiderShopDashboard from './LiderShopDashboard';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import ProductsAdminSection from './sections/ProductsAdminSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';

export default function SecondAdminLayout({ onGoToStore, onSelectProduct }) {
  const { isAuthenticated } = useAuth();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');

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
    setActiveMenu('orders_view');
  };

  return (
    <div className="min-h-screen bg-[#0a0e17] text-[#c3cdd7] flex">
      {/* 2nd Admin Dark Sidebar matching 2nd screenshot */}
      <LiderShopSidebar
        activeMenu={activeMenu}
        setActiveMenu={(menu) => {
          if (menu === 'new_orders') {
            setSelectedStatusFilter('new');
            setActiveMenu('orders_view');
            return;
          }
          setActiveMenu(menu);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <LiderShopHeader
          title={activeTitle}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onGoToStore={onGoToStore}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {activeMenu === 'dashboard' && (
            <LiderShopDashboard onSelectStatus={handleTileSelect} />
          )}

          {activeMenu === 'orders_view' && (
            <CrmDashboard initialTab={selectedStatusFilter} />
          )}

          {activeMenu === 'offers' && (
            <ProductsAdminSection
              onSelectProduct={(id) => onSelectProduct && onSelectProduct(id)}
            />
          )}

          {activeMenu === 'statistics' && (
            <GlobalAuditHistory />
          )}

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

          {![
            'dashboard',
            'orders_view',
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
