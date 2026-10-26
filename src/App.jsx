import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Header from './components/common/Header';
import VitrinaView from './components/vitrina/VitrinaView';
import ProductDetailPage from './components/vitrina/ProductDetailPage';
import FirstAdminLayout from './components/admin/FirstAdminLayout';
import SecondAdminLayout from './components/admin/SecondAdminLayout';
import OperatorCourierLayout from './components/admin/OperatorCourierLayout';
import AdminLogin from './components/admin/AdminLogin';
import LoginModal from './components/auth/LoginModal';

function getActiveRoute() {
  if (typeof window === 'undefined') return 'store';
  const host = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();

  if (path.startsWith('/register') || hash.startsWith('#/register')) {
    return 'register_page';
  }
  if (path.startsWith('/login') || hash.startsWith('#/login')) {
    return 'login_page';
  }

  // 4-chi Panel: Operator va Kuryer ishchi paneli (/operator yoki /courier)
  if (
    host.startsWith('operator.') ||
    path.startsWith('/operator') ||
    path.startsWith('/courier') ||
    hash.startsWith('#/operator')
  ) {
    return 'operator_panel';
  }

  // 2-chi Panel: Reklamachi/Targetolog kabineti (/targetolog, /affiliate yoki /dashboard)
  if (
    host.startsWith('target.') ||
    host.startsWith('affiliate.') ||
    path.startsWith('/targetolog') ||
    path.startsWith('/affiliate') ||
    path.startsWith('/dashboard') ||
    path.startsWith('/stats') ||
    hash.startsWith('#/targetolog') ||
    hash.startsWith('#/dashboard')
  ) {
    return 'second_admin';
  }

  // 3-chi Panel: Superadmin boshqaruv paneli (/superadmin yoki /admin)
  if (
    path.startsWith('/superadmin') ||
    path.startsWith('/admin') ||
    path.startsWith('/crm') ||
    path.startsWith('/panel') ||
    hash.startsWith('#/superadmin') ||
    hash.startsWith('#/admin')
  ) {
    return 'first_admin';
  }

  // 1-chi Panel: Xaridorlar vitrinasi (/)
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

  if (currentRoute === 'register_page' || currentRoute === 'login_page') {
    return (
      <AdminLogin
        initialMode={currentRoute === 'register_page' ? 'register' : 'login'}
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
      />
    );
  }

  // 4-chi Panel: Operator va Kuryer ishchi paneli (/operator)
  if (currentRoute === 'operator_panel') {
    return (
      <OperatorCourierLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={() => navigateTo('/superadmin')}
        onGoToDashboard={() => navigateTo('/targetolog')}
      />
    );
  }

  // 3-chi Panel: Superadmin boshqaruv paneli (/superadmin)
  if (currentRoute === 'first_admin') {
    return (
      <FirstAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToDashboard={() => navigateTo('/targetolog')}
        onSelectProduct={(id) => {
          setSelectedProductId(id);
          navigateTo('/');
        }}
      />
    );
  }

  // 2-chi Panel: Reklamachi/Targetolog kabineti (/targetolog)
  if (currentRoute === 'second_admin') {
    return (
      <SecondAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={() => navigateTo('/superadmin')}
        onSelectProduct={(id) => {
          setSelectedProductId(id);
          navigateTo('/');
        }}
      />
    );
  }

  // 1-chi Panel: Xaridorlar Vitrinasi (/)
  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col">
      <Header
        onLogoClick={() => setSelectedProductId(null)}
        onNavigate={(path) => navigateTo(path)}
      />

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

      <LoginModal />

      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80 mt-auto py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-black text-xs">
              L
            </div>
            <span className="font-bold text-white text-sm">LiderMarket</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">4 ta moduldan iborat CPA va E-Commerce tizimi</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[11px]">
            <button
              type="button"
              onClick={() => navigateTo('/operator')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Operator & Kuryer (/operator)
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/targetolog')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Reklamachi (/targetolog)
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/superadmin')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Superadmin (/superadmin)
            </button>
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
