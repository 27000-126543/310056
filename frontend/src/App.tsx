import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuthStore, useNotificationStore } from './store';
import { initSocket, disconnectSocket } from './utils/socket';
import Login from './pages/Login';
import MainLayout from './components/MainLayout';
import Dashboard from './pages/Dashboard';
import OrderManagement from './pages/OrderManagement';
import CreateOrder from './pages/CreateOrder';
import ProductionManagement from './pages/ProductionManagement';
import PurchaseManagement from './pages/PurchaseManagement';
import QualityInspection from './pages/QualityInspection';
import InventoryManagement from './pages/InventoryManagement';
import DeliveryManagement from './pages/DeliveryManagement';
import DeliveryTaskList from './pages/DeliveryTaskList';
import ReturnManagement from './pages/ReturnManagement';
import CreateReturn from './pages/CreateReturn';
import FinanceReport from './pages/FinanceReport';
import NotificationCenter from './pages/NotificationCenter';

const App: React.FC = () => {
  const { token, loadUser, user } = useAuthStore();
  const { fetchUnreadCount } = useNotificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (token) {
        await loadUser();
        initSocket();
        fetchUnreadCount();
      }
      setLoading(false);
    };
    init();
  }, [token, loadUser, fetchUnreadCount]);

  useEffect(() => {
    if (token) {
      initSocket();
    } else {
      disconnectSocket();
    }
  }, [token]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/orders" element={<OrderManagement />} />
        <Route path="/orders/create" element={<CreateOrder />} />
        <Route path="/production" element={<ProductionManagement />} />
        <Route path="/purchase" element={<PurchaseManagement />} />
        <Route path="/quality" element={<QualityInspection />} />
        <Route path="/inventory" element={<InventoryManagement />} />
        <Route path="/delivery" element={<DeliveryManagement />} />
        <Route path="/delivery/tasks" element={<DeliveryTaskList />} />
        <Route path="/returns" element={<ReturnManagement />} />
        <Route path="/returns/create" element={<CreateReturn />} />
        <Route path="/finance" element={<FinanceReport />} />
        <Route path="/notifications" element={<NotificationCenter />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
};

export default App;
