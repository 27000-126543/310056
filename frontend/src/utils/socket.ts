import { io, Socket } from 'socket.io-client';
import { message } from 'antd';
import { useAuthStore, useNotificationStore } from '../store';

let socket: Socket | null = null;

export const initSocket = () => {
  if (socket) {
    return socket;
  }

  const token = localStorage.getItem('token');
  if (!token) {
    return null;
  }

  socket = io('http://localhost:3001', {
    auth: {
      token
    }
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket?.id);
    const user = useAuthStore.getState().user;
    if (user) {
      socket?.emit('join', user._id);
      socket?.emit('join-role', user.role);
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('notification', (notification) => {
    console.log('收到新通知:', notification);
    useNotificationStore.getState().addNotification(notification);
    
    const typeMap: Record<string, 'success' | 'info' | 'warning' | 'error'> = {
      order: 'info',
      quality: 'warning',
      production: 'success',
      delivery: 'info',
      return: 'warning',
      finance: 'info'
    };
    
    message.open({
      type: typeMap[notification.type] || 'info',
      content: (
        <div>
          <div style={{ fontWeight: 'bold' }}>{notification.title}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>{notification.content}</div>
        </div>
      ),
      duration: 5,
      onClick: () => {
        window.location.href = '/notifications';
      }
    });
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;
