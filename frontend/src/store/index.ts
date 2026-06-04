import { create } from 'zustand';
import axios from 'axios';
import dayjs from 'dayjs';
import { User, Notification } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  
  login: async (username: string, password: string) => {
    const response = await axios.post('/api/auth/login', { username, password });
    const { token, user } = response.data;
    
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    set({ token, user });
  },
  
  logout: () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    set({ token: null, user: null });
  },
  
  loadUser: async () => {
    const token = get().token;
    if (!token) return;
    
    try {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const response = await axios.get('/api/auth/me');
      set({ user: response.data });
    } catch (error) {
      get().logout();
    }
  }
}));

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  addNotification: (notification: Notification) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  
  fetchNotifications: async () => {
    const response = await axios.get('/api/finance/notifications?limit=50');
    set({ notifications: response.data });
  },
  
  fetchUnreadCount: async () => {
    const response = await axios.get('/api/finance/notifications/unread-count');
    set({ unreadCount: response.data.count });
  },
  
  markAsRead: async (id: string) => {
    await axios.put(`/api/finance/notifications/${id}/read`);
    set({
      notifications: get().notifications.map(n => 
        n._id === id ? { ...n, isRead: true } : n
      ),
      unreadCount: Math.max(0, get().unreadCount - 1)
    });
  },
  
  markAllAsRead: async () => {
    await axios.post('/api/finance/notifications/read-all');
    set({
      notifications: get().notifications.map(n => ({ ...n, isRead: true })),
      unreadCount: 0
    });
  },
  
  addNotification: (notification: Notification) => {
    set({
      notifications: [notification, ...get().notifications].slice(0, 50),
      unreadCount: get().unreadCount + 1
    });
  }
}));
