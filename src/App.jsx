import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getRouteForRole, normalizeRole } from './services/authService';
import { productsService, getMappedProductForStream } from './services/productsService';
import { ShieldAlert, ArrowRight, LogOut, Store } from 'lucide-react';
import Header from './components/common/Header';
import VitrinaView from './components/vitrina/VitrinaView';
import ProductDetailPage from './components/vitrina/ProductDetailPage';
import FirstAdminLayout from './components/admin/FirstAdminLayout';
import SecondAdminLayout from './components/admin/SecondAdminLayout';
import OperatorCourierLayout from './components/admin/OperatorCourierLayout';
import AdminLogin from './components/admin/AdminLogin';
import LoginModal from './components/auth/LoginModal';

const ROLE_LABELS = {
  admin: 'Superadmin',
  affiliate: 'Targetolog / Reklamachi',
  operator: 'Operator',
  courier: 'Kuryer',
};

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

  // 5-chi Panel: Kuryer ishchi paneli (/courier)
  if (path.startsWith('/courier') || hash.startsWith('#/courier')) {
    return 'courier_panel';
  }

  // 4-chi Panel: Operator ishchi paneli (/operator)
  if (
    host.startsWith('operator.') ||
    path.startsWith('/operator') ||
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

  // 3-chi Panel: Superadmin boshqaruv paneli (/superadmin, /superuser yoki /admin)
  if (
    path.startsWith('/superadmin') ||
    path.startsWith('/superuser') ||
    path.startsWith('/admin') ||
    path.startsWith('/crm') ||
    path.startsWith('/panel') ||
    hash.startsWith('#/superadmin') ||
    hash.startsWith('#/superuser') ||
    hash.startsWith('#/admin')
  ) {
    return 'first_admin';
  }

  // 1-chi Panel: Xaridorlar vitrinasi (/)
  return 'store';
}

function AccessDeniedView({ username, userRole, requiredLabel, ownPanelPath, onGoOwnPanel, onSwitchAccount, onGoStore }) {
  const currentRoleLabel = ROLE_LABELS[userRole] || userRole;
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-7 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-[11px] font-extrabold uppercase tracking-wider">
            403 • Kirish taqiqlangan
          </span>
          <h2 className="text-xl font-extrabold text-white">
            Bu sahifa faqat {requiredLabel} uchun!
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Siz hozir <span className="text-white font-bold">{username}</span> (
            <span className="text-emerald-400 font-bold">{currentRoleLabel}</span>) hisobi bilan
            tizimga kirgansiz. Ushbu bo&apos;limga kirish huquqingiz yo&apos;q.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onGoOwnPanel}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-2xl transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>O&apos;z panelimga o&apos;tish ({ownPanelPath})</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSwitchAccount}
            className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-2xl border border-slate-700 transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-amber-400" />
            <span>Hisobdan chiqish va {requiredLabel} bo&apos;lib kirish</span>
          </button>

          <button
            type="button"
            onClick={onGoStore}
            className="w-full py-2.5 px-4 text-slate-400 hover:text-white font-semibold text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Xaridorlar vitrinasiga o&apos;tish</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function getInitialProductIdFromUrl() {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/product\/(\d+)/i);
  if (pathMatch) return Number(pathMatch[1]);
  const params = new URLSearchParams(window.location.search);
  const prodParam = params.get('product');
  if (prodParam && !Number.isNaN(Number(prodParam))) {
    return Number(prodParam);
  }
  const streamId = params.get('stream');
  if (streamId) {
    const mappedProd = getMappedProductForStream(streamId);
    if (mappedProd) return Number(mappedProd);
  }
  return null;
}

function AppContent() {
  const { isAuthenticated, user, logout } = useAuth();
  const [currentRoute, setCurrentRoute] = useState(getActiveRoute);
  const [selectedProductId, setSelectedProductId] = useState(getInitialProductIdFromUrl);

  const userRole = isAuthenticated
    ? normalizeRole(user?.role, user?.username) || 'operator'
    : null;
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pathMatch = window.location.pathname.match(/^\/product\/(\d+)/i);
    if (pathMatch) {
      setSelectedProductId(Number(pathMatch[1]));
    }
    const params = new URLSearchParams(window.location.search);
    const prodParam = params.get('product');
    if (prodParam && !Number.isNaN(Number(prodParam))) {
      setSelectedProductId(Number(prodParam));
    }
    const streamId = params.get('stream');
    if (streamId) {
      sessionStorage.setItem('active_stream_id', streamId);
      const mappedProd = getMappedProductForStream(streamId);
      if (mappedProd) {
        setSelectedProductId((prev) => prev || Number(mappedProd));
      } else if (!pathMatch && !prodParam) {
        productsService
          .resolveStreamProduct(streamId)
          .then((resolvedProdId) => {
            if (resolvedProdId) {
              setSelectedProductId((prev) => prev || Number(resolvedProdId));
            }
          })
          .catch(() => null);
      }

      productsService
        .recordStreamVisit(streamId)
        .then((streamData) => {
          if (streamData?.product) {
            setSelectedProductId((prev) => prev || Number(streamData.product));
          }
        })
        .catch(() => null);
    }
  }, [currentRoute]);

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

  const ownPanelPath = isAuthenticated ? getRouteForRole(userRole, user?.username) : '/login';

  // Agar foydalanuvchi allaqachon tizimga kirgan bo'lsa va /login sahifasida refresh qilsa,
  // login oynasiga chiqarib yubormasdan o'z paneliga yo'naltiramiz
  useEffect(() => {
    if (isAuthenticated && currentRoute === 'login_page') {
      window.history.replaceState({}, '', ownPanelPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [isAuthenticated, currentRoute, ownPanelPath]);

  const effectiveRoute =
    isAuthenticated && currentRoute === 'login_page'
      ? userRole === 'admin'
        ? 'first_admin'
        : userRole === 'affiliate'
        ? 'second_admin'
        : userRole === 'courier'
        ? 'courier_panel'
        : 'operator_panel'
      : currentRoute;

  if (effectiveRoute === 'register_page' || effectiveRoute === 'login_page') {
    return (
      <AdminLogin
        initialMode={effectiveRoute === 'register_page' ? 'register' : 'login'}
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
      />
    );
  }

  // 3-chi Panel: Superadmin boshqaruv paneli (/superadmin, /superuser, /admin)
  if (effectiveRoute === 'first_admin') {
    if (isAuthenticated && !isAdmin) {
      return (
        <AccessDeniedView
          username={user?.username}
          userRole={userRole}
          requiredLabel="Superadmin"
          ownPanelPath={ownPanelPath}
          onGoOwnPanel={() => navigateTo(ownPanelPath)}
          onSwitchAccount={() => logout()}
          onGoStore={() => navigateTo('/')}
        />
      );
    }
    return (
      <FirstAdminLayout
        onGoToStore={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onGoToDashboard={() => navigateTo('/targetolog')}
        onSelectProduct={(id, streamId) => {
          setSelectedProductId(id);
          const sId = streamId || sessionStorage.getItem('active_stream_id');
          navigateTo(sId ? `/product/${id}?stream=${sId}` : `/product/${id}`);
        }}
      />
    );
  }

  // 2-chi Panel: Reklamachi/Targetolog kabineti (/targetolog)
  if (effectiveRoute === 'second_admin') {
    if (isAuthenticated && !isAdmin && userRole !== 'affiliate') {
      return (
        <AccessDeniedView
          username={user?.username}
          userRole={userRole}
          requiredLabel="Targetolog / Reklamachi"
          ownPanelPath={ownPanelPath}
          onGoOwnPanel={() => navigateTo(ownPanelPath)}
          onSwitchAccount={() => logout()}
          onGoStore={() => navigateTo('/')}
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
        onSelectProduct={(id, streamId) => {
          setSelectedProductId(id);
          const sId = streamId || sessionStorage.getItem('active_stream_id');
          navigateTo(sId ? `/product/${id}?stream=${sId}` : `/product/${id}`);
        }}
      />
    );
  }

  // 4-chi Panel: Operator ishchi paneli (/operator)
  if (effectiveRoute === 'operator_panel') {
    if (isAuthenticated && !isAdmin && userRole !== 'operator') {
      return (
        <AccessDeniedView
          username={user?.username}
          userRole={userRole}
          requiredLabel="Operator"
          ownPanelPath={ownPanelPath}
          onGoOwnPanel={() => navigateTo(ownPanelPath)}
          onSwitchAccount={() => logout()}
          onGoStore={() => navigateTo('/')}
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

  // 5-chi Panel: Kuryer ishchi paneli (/courier)
  if (effectiveRoute === 'courier_panel') {
    if (isAuthenticated && !isAdmin && userRole !== 'courier') {
      return (
        <AccessDeniedView
          username={user?.username}
          userRole={userRole}
          requiredLabel="Kuryer"
          ownPanelPath={ownPanelPath}
          onGoOwnPanel={() => navigateTo(ownPanelPath)}
          onSwitchAccount={() => logout()}
          onGoStore={() => navigateTo('/')}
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

  // 1-chi Panel: Xaridorlar Vitrinasi (/)
  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col">
      <Header
        onLogoClick={() => {
          setSelectedProductId(null);
          navigateTo('/');
        }}
        onNavigate={(path) => navigateTo(path)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {selectedProductId ? (
          <ProductDetailPage
            productId={selectedProductId}
            onBack={() => {
              setSelectedProductId(null);
              navigateTo('/');
            }}
            onSelectProduct={(id) => {
              setSelectedProductId(id);
              window.history.pushState({}, '', `/product/${id}${window.location.search}`);
            }}
            onOrderSuccess={() => {}}
          />
        ) : (
          <VitrinaView
            onSelectProduct={(id) => {
              setSelectedProductId(id);
              window.history.pushState({}, '', `/product/${id}${window.location.search}`);
            }}
            onOrderPlaced={() => {}}
          />
        )}
      </main>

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
      <LoginModal />
    </AuthProvider>
  );
}
