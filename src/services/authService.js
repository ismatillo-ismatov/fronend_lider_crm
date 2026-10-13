import api from './api';

export const authService = {
  // Foydalanuvchi tizimga kirishi (JWT Token olish)
  login: async (username, password) => {
    const response = await api.post('/api/token/', { username, password });
    if (response.data?.access) {
      localStorage.setItem('access_token', response.data.access);
      if (response.data.refresh) {
        localStorage.setItem('refresh_token', response.data.refresh);
      }
      localStorage.setItem('username', username);
    }
    return response.data;
  },

  // Tizimdan chiqish
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
  },

  // Tokenni yangilash
  refreshToken: async () => {
    const refresh = localStorage.getItem('refresh_token');
    if (!refresh) throw new Error('Refresh token topilmadi');
    const response = await api.post('/api/resresh/', { refresh });
    if (response.data?.access) {
      localStorage.setItem('access_token', response.data.access);
    }
    return response.data;
  },

  // Saqlangan foydalanuvchi
  getStoredUser: () => {
    const token = localStorage.getItem('access_token');
    const username = localStorage.getItem('username');
    if (token && username) {
      return { username, token };
    }
    return null;
  },
};
