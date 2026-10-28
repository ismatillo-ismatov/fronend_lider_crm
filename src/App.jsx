import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getRouteForRole, normalizeRole } from './services/authService';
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
    hash.startsWith('#/operator') ||
    hash.startsWith('#/courier')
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
  const { isAuthenticated, user } = useAuth();
  const [currentRoute, setCurrentRoute] = useState(getActiveRoute);
  const [selectedProductId, setSelectedProductId] = useState(null);

  const userRole = isAuthenticated
    ? normalizeRole(user?.role, user?.username) || 'operator'
    : null;
  const isAdmin = userRole === 'admin';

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

  // ProtectedRoute (URL Guard): Foydalanuvchi o'z rolidan boshqa panel URL manziliga kirmoqchi bo'lsa, darhol o'z paneliga redirect qilinadi
  useEffect(() => {
    if (!isAuthenticated || !userRole || isAdmin) return;

    const path = window.location.pathname.toLowerCase();
    const ownPanelPath = getRouteForRole(userRole, user?.username);

    // 1. Hech bir oddiy rol (/admin, /superadmin, /crm, /panel) ga kira olmaydi
    if (currentRoute === 'first_admin') {
      window.history.replaceState({}, '', ownPanelPath);
      setCurrentRoute(getActiveRoute());
      return;
    }

    // 2. Operator faqat /operator va / (Vitrina) ga kira oladi (/targetolog yoki /courier ga emas)
    if (userRole === 'operator') {
      if (currentRoute === 'second_admin' || path.startsWith('/courier')) {
        window.history.replaceState({}, '', '/operator');
        setCurrentRoute(getActiveRoute());
      }
      return;
    }

    // 3. Kuryer faqat /courier ga kira oladi (/targetolog, /superadmin, /operator ga emas)
    if (userRole === 'courier') {
      if (currentRoute === 'second_admin' || path.startsWith('/operator')) {
        window.history.replaceState({}, '', '/courier');
        setCurrentRoute(getActiveRoute());
      }
      return;
    }

    // 4. Reklamachi (affiliate) faqat /targetolog va / (Vitrina) ga kira oladi (/operator, /courier, /superadmin ga emas)
    if (userRole === 'affiliate') {
      if (currentRoute === 'operator_panel') {
        window.history.replaceState({}, '', '/targetolog');
        setCurrentRoute(getActiveRoute());
      }
    }
  }, [isAuthenticated, userRole, isAdmin, currentRoute, user?.username]);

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

  // ProtectedRoute Render Guard: Agar admin bo'lmasa va first_admin route bo'lsa, o'z panelini ko'rsatamiz
  if (currentRoute === 'first_admin' && isAuthenticated && !isAdmin) {
    if (userRole === 'affiliate') {
      return (
        <SecondAdminLayout
          onGoToStore={() => {
            setSelectedProductId(null);
            navigateTo('/');
          }}
          onGoToAdmin={null}
          onSelectProduct={(id) => {
            setSelectedProductId(id);
            navigateTo('/');
          }}
        />
      );
    }
    return (
      <OperatorCourierLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={null}
        onGoToDashboard={null}
      />
    );
  }

  // 4-chi Panel: Operator va Kuryer ishchi paneli (/operator yoki /courier)
  if (currentRoute === 'operator_panel') {
    if (isAuthenticated && userRole === 'affiliate') {
      return (
        <SecondAdminLayout
          onGoToStore={() => {
            setSelectedProductId(null);
            navigateTo('/');
          }}
          onGoToAdmin={null}
          onSelectProduct={(id) => {
            setSelectedProductId(id);
            navigateTo('/');
          }}
        />
      );
    }
    return (
      <OperatorCourierLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={isAdmin ? () => navigateTo('/superadmin') : null}
        onGoToDashboard={isAdmin ? () => navigateTo('/targetolog') : null}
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
    if (isAuthenticated && (userRole === 'operator' || userRole === 'courier')) {
      return (
        <OperatorCourierLayout
          onGoToStore={() => {
            setSelectedProductId(null);
            navigateTo('/');
          }}
          onGoToAdmin={null}
          onGoToDashboard={null}
        />
      );
    }
    return (
      <SecondAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToAdmin={isAdmin ? () => navigateTo('/superadmin') : null}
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
            <span className="text-slate-400">Onlayn Bozor va CPA Ekotizimi</span>
          </div>

          {isAuthenticated && (
            <div className="flex flex-wrap items-center gap-5 text-[11px]">
              {(isAdmin || userRole === 'operator') && (
                <button
                  type="button"
                  onClick={() => navigateTo('/operator')}
                  className="hover:text-emerald-400 transition cursor-pointer"
                >
                  Operator (/operator)
                </button>
              )}
              {(isAdmin || userRole === 'courier') && (
                <button
                  type="button"
                  onClick={() => navigateTo('/courier')}
                  className="hover:text-emerald-400 transition cursor-pointer"
                >
                  Kuryer (/courier)
                </button>
              )}
              {(isAdmin || userRole === 'affiliate') && (
                <button
                  type="button"
                  onClick={() => navigateTo('/targetolog')}
                  className="hover:text-emerald-400 transition cursor-pointer"
                >
                  Reklamachi (/targetolog)
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigateTo('/superadmin')}
                  className="hover:text-emerald-400 transition cursor-pointer"
                >
                  Superadmin (/superadmin)
                </button>
              )}
            </div>
          )}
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
