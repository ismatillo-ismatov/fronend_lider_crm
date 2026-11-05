import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import LiderShopSidebar from './LiderShopSidebar';
import { LIDERSHOP_MENU_ITEMS } from '../../utils/adminMenus';
import LiderShopHeader from './LiderShopHeader';
import LiderShopDashboard from './LiderShopDashboard';
import AdminLogin from './AdminLogin';
import CrmDashboard from '../crm/CrmDashboard';
import ProductsAdminSection from './sections/ProductsAdminSection';
import StreamsAdminSection from './sections/StreamsAdminSection';
import AffiliatePaymentSection from './sections/AffiliatePaymentSection';
import GlobalAuditHistory from '../crm/GlobalAuditHistory';
import GenericAdminSection from './sections/GenericAdminSection';

export default function SecondAdminLayout({ onGoToStore, onGoToAdmin, onSelectProduct }) {
  const { isAuthenticated } = useAuth();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');

  if (!isAuthenticated) {
    return <AdminLogin onGoToStore={onGoToStore} />;
  }

  const activeItem = LIDERSHOP_MENU_ITEMS.find((m) => m.id === activeMenu);
  const activeTitle = activeItem ? activeItem.label : 'Analitika & Moliya';

  const handleTileSelect = (statusId) => {
    setSelectedStatusFilter(statusId || 'all');
    setActiveMenu('new_orders');
  };

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex">
      <LiderShopSidebar
        activeMenu={activeMenu}
        setActiveMenu={(menu) => {
          if (menu === 'new_orders') {
            setSelectedStatusFilter('all');
            setActiveMenu('new_orders');
            return;
          }
          setActiveMenu(menu);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <LiderShopHeader
          title={activeTitle}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onGoToStore={onGoToStore}
          onGoToAdmin={onGoToAdmin}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeMenu === 'dashboard' && (
            <LiderShopDashboard
              onSelectStatus={handleTileSelect}
              onGoToStreams={() => setActiveMenu('streams')}
              onGoToOffers={() => setActiveMenu('offers')}
            />
          )}

          {(activeMenu === 'new_orders' || activeMenu === 'orders_view') && (
            <CrmDashboard initialTab={selectedStatusFilter} />
          )}

          {activeMenu === 'offers' && (
            <ProductsAdminSection
              onSelectProduct={(id, streamId) => onSelectProduct && onSelectProduct(id, streamId)}
              onGoToStreams={() => setActiveMenu('streams')}
            />
          )}

          {activeMenu === 'streams' && (
            <StreamsAdminSection
              onSelectProduct={(id, streamId) => onSelectProduct && onSelectProduct(id, streamId)}
            />
          )}

          {activeMenu === 'payment' && (
            <AffiliatePaymentSection showForm={true} />
          )}

          {activeMenu === 'balance_history' && (
            <AffiliatePaymentSection showForm={false} />
          )}

          {activeMenu === 'statistics' && (
            <GlobalAuditHistory />
          )}

          {activeMenu === 'api_docs' && (
            <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center space-y-4 shadow-xs">
              <h2 className="text-xl font-extrabold text-slate-900">Backend API Hujjatlari</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                LiderMarket CRM tizimining `http://localhost:8000` dagi jonli REST API interfeysi
              </p>
              <a
                href="http://localhost:8000/api/products/products/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-emerald-600 hover:bg-slate-900 text-white font-bold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition"
              >
                <span>API Endpointni ko&apos;rish</span>
              </a>
            </div>
          )}

          {![
            'dashboard',
            'new_orders',
            'orders_view',
            'offers',
            'streams',
            'payment',
            'balance_history',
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
