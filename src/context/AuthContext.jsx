import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, getRouteForRole } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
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

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = async (username, password, { redirectByRole = true } = {}) => {
    const data = await authService.login(username, password);
    const loggedInUser = {
      username: data.username || username,
      token: data.access,
      role: data.role || 'admin',
    };
    setUser(loggedInUser);
    setIsLoginModalOpen(false);

    if (redirectByRole && typeof window !== 'undefined') {
      const targetRoute = getRouteForRole(loggedInUser.role);
      window.history.pushState({}, '', targetRoute);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }

    return data;
  };

  const register = async (payload) => {
    // Ro'yxatdan o'tganda foydalanuvchini tizimga kiritmaymiz!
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
