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

  // 1-chi Admin Panel: /admin (1-chi skrinshotdagi kuryerlar, operatorlar, foydalanuvchilar paneli)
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

  // 2-chi Admin Panel: /dashboard (2-chi skrinshotdagi Dashboard, moliya, 13 ta status kartalari)
  if (currentRoute === 'second_admin') {
    return (
      <SecondAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onSelectProduct={(id) => {
          setSelectedProductId(id);
          navigateTo('/');
        }}
      />
    );
  }

  // Asosiy Mijozlar Vitrinasi: / (hech qanday admin tugmasi yo'q)
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Public Storefront Header */}
      <Header onLogoClick={() => setSelectedProductId(null)} />

      {/* Main Showcase Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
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

      {/* Public Storefront Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700">LiderShop.uz</span>
            <span>•</span>
            <span className="text-slate-400">Barcha huquqlar himoyalangan</span>
          </div>

          <div className="text-slate-400 text-[11px]">
            © {new Date().getFullYear()} LiderShop Onlayn Savdo Tizimi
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
