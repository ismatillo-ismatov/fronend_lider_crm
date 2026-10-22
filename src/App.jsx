import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Header from './components/common/Header';
import VitrinaView from './components/vitrina/VitrinaView';
import ProductDetailPage from './components/vitrina/ProductDetailPage';
import FirstAdminLayout from './components/admin/FirstAdminLayout';
import SecondAdminLayout from './components/admin/SecondAdminLayout';
import LoginModal from './components/auth/LoginModal';

function getActiveRoute() {
  if (typeof window === 'undefined') return 'store';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();

  // 2-chi Admin Panel (/dashboard, /stats, /admin2)
  if (
    path.startsWith('/dashboard') ||
    path.startsWith('/stats') ||
    path.startsWith('/admin2') ||
    hash.startsWith('#/dashboard') ||
    hash.startsWith('#/stats')
  ) {
    return 'second_admin';
  }

  // 1-chi Admin Panel (/admin, /crm, /panel)
  if (
    path.startsWith('/admin') ||
    path.startsWith('/crm') ||
    path.startsWith('/panel') ||
    hash.startsWith('#/admin') ||
    hash.startsWith('#/crm')
  ) {
    return 'first_admin';
  }

  // Mijozlar vitrinasi (/)
  return 'store';
}

function AppContent() {
  const [currentRoute, setCurrentRoute] = useState(getActiveRoute);
  const [selectedProductId, setSelectedProductId] = useState(null);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(getActiveRoute());
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setCurrentRoute(getActiveRoute());
  };

  // 1-chi Admin Panel: /admin
  if (currentRoute === 'first_admin') {
    return (
      <FirstAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToDashboard={() => navigateTo('/dashboard')}
        onSelectProduct={(id) => {
          setSelectedProductId(id);
          navigateTo('/');
        }}
      />
    );
  }

  // 2-chi Admin Panel: /dashboard
  if (currentRoute === 'second_admin') {
    return (
      <SecondAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={() => navigateTo('/admin')}
        onSelectProduct={(id) => {
          setSelectedProductId(id);
          navigateTo('/');
        }}
      />
    );
  }

  // Asosiy Mijozlar Vitrinasi: /
  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col">
      {/* Public Storefront Header */}
      <Header
        onLogoClick={() => setSelectedProductId(null)}
        onNavigate={(path) => navigateTo(path)}
      />

      {/* Main Showcase Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {selectedProductId ? (
          <ProductDetailPage
            productId={selectedProductId}
            onBack={() => setSelectedProductId(null)}
            onSelectProduct={(id) => setSelectedProductId(id)}
            onOrderSuccess={() => {}}
          />
        ) : (
          <VitrinaView
            onSelectProduct={(id) => setSelectedProductId(id)}
            onOrderPlaced={() => {}}
          />
        )}
      </main>

      {/* Login Modal */}
      <LoginModal />

      {/* Modern Storefront Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80 mt-auto py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-black text-xs">
              L
            </div>
            <span className="font-bold text-white text-sm">LiderMarket</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Yagona savdo va logistika ekotizimi</span>
          </div>

          <div className="flex items-center space-x-6 text-[11px]">
            <button
              type="button"
              onClick={() => navigateTo('/admin')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              CRM Boshqaruv
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/dashboard')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Analitika & Moliya
            </button>
            <span className="text-slate-500">
              © {new Date().getFullYear()} Barcha huquqlar himoyalangan
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
