import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, getRouteForRole } from '../services/authService';
import { ensureFreshAccessToken } from '../services/api';
import { getAuthItem, isJwtExpired, setAuthItem } from '../utils/authStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getStoredUser());
  const [loading, setLoading] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register'

  useEffect(() => {
    const stored = authService.getStoredUser();
    if (stored) {
      setUser(stored);
    }
    setLoading(false);

    const handleUnauthorized = () => {
      setUser(null);
    };

    const handleTokenRefreshed = (e) => {
      const newToken = e?.detail?.access || getAuthItem('access_token');
      if (!newToken) return;
      setUser((prev) => (prev ? { ...prev, token: newToken } : authService.getStoredUser()));
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
    };
  }, []);

  // Aktiv tab sessiyasini fonda avtomatik yangilab turish (refresh bosilganda token eskirib qolmasligi uchun)
  useEffect(() => {
    if (!user?.username) return undefined;

    const keepSessionAlive = () => {
      const isLocal = getAuthItem('is_approved_local_session') === 'true';
      if (isLocal) return;
      const currentToken = getAuthItem('access_token');
      if (
        currentToken &&
        !currentToken.startsWith('approved_local_token_') &&
        !currentToken.startsWith('session_') &&
        isJwtExpired(currentToken, 30)
      ) {
        ensureFreshAccessToken().catch(() => {});
      }
    };

    keepSessionAlive();
    const intervalId = window.setInterval(keepSessionAlive, 45_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        keepSessionAlive();
      }
    };

    window.addEventListener('focus', keepSessionAlive);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', keepSessionAlive);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user?.username]);

  const login = async (username, password, { redirectByRole = true } = {}) => {
    const data = await authService.login(username, password);
    const resolvedUsername = data.username || username;
    const resolvedToken =
      data.access ||
      getAuthItem('access_token') ||
      `session_${Date.now()}`;
    const resolvedRole = data.role || getAuthItem('user_role') || 'operator';

    setAuthItem('access_token', resolvedToken);
    setAuthItem('username', resolvedUsername);
    setAuthItem('user_role', resolvedRole);

    const loggedInUser = {
      id: data.id ?? null,
      username: resolvedUsername,
      token: resolvedToken,
      role: resolvedRole,
    };
    setUser(loggedInUser);
    setIsLoginModalOpen(false);

    if (redirectByRole && typeof window !== 'undefined') {
      const targetRoute = getRouteForRole(loggedInUser.role, loggedInUser.username);
      window.history.pushState({}, '', targetRoute);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }

    return data;
  };

  const register = async (payload) => {
    return authService.register(payload);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const openLoginModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setIsLoginModalOpen(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        isLoginModalOpen,
        setIsLoginModalOpen,
        authModalTab,
        setAuthModalTab,
        openLoginModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
