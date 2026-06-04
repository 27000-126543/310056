import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Button, Tooltip, Divider } from 'antd';
import {
  DashboardOutlined,
  ShoppingCartOutlined,
  ProductOutlined,
  ShoppingOutlined,
  SafetyOutlined,
  StockOutlined,
  TruckOutlined,
  RollbackOutlined,
  PieChartOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore, useNotificationStore } from '../store';
import { roleLabels } from '../types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const { Header, Sider, Content } = Layout;

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount, fetchUnreadCount, markAllAsRead } = useNotificationStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const getMenuItems = () => {
    const baseItems = [
      {
        key: '/',
        icon: <DashboardOutlined />,
        label: '工作台'
      }
    ];

    if (!user) return baseItems;

    const role = user.role;

    if (role === 'store_manager') {
      return [
        ...baseItems,
        {
          key: '/orders',
          icon: <ShoppingCartOutlined />,
          label: '订单管理'
        },
        {
          key: '/orders/create',
          icon: <PlusOutlined />,
          label: '创建订单'
        },
        {
          key: '/delivery/tasks',
          icon: <TruckOutlined />,
          label: '配送收货'
        },
        {
          key: '/returns',
          icon: <RollbackOutlined />,
          label: '退货管理'
        },
        {
          key: '/returns/create',
          icon: <PlusOutlined />,
          label: '申请退货'
        },
        {
          key: '/inventory',
          icon: <StockOutlined />,
          label: '库存查询'
        }
      ];
    }

    if (role === 'production') {
      return [
        ...baseItems,
        {
          key: '/orders',
          icon: <ShoppingCartOutlined />,
          label: '门店订单'
        },
        {
          key: '/production',
          icon: <ProductOutlined />,
          label: '生产管理'
        },
        {
          key: '/inventory',
          icon: <StockOutlined />,
          label: '库存管理'
        }
      ];
    }

    if (role === 'purchase') {
      return [
        ...baseItems,
        {
          key: '/production',
          icon: <ProductOutlined />,
          label: '生产计划'
        },
        {
          key: '/purchase',
          icon: <ShoppingOutlined />,
          label: '采购管理'
        },
        {
          key: '/quality',
          icon: <SafetyOutlined />,
          label: '质检管理'
        },
        {
          key: '/inventory',
          icon: <StockOutlined />,
          label: '原材料库存'
        }
      ];
    }

    if (role === 'logistics') {
      return [
        ...baseItems,
        {
          key: '/delivery',
          icon: <TruckOutlined />,
          label: '配送调度'
        },
        {
          key: '/delivery/tasks',
          icon: <ShoppingCartOutlined />,
          label: '配送任务'
        },
        {
          key: '/returns',
          icon: <RollbackOutlined />,
          label: '退货处理'
        }
      ];
    }

    if (role === 'finance') {
      return [
        ...baseItems,
        {
          key: '/finance',
          icon: <PieChartOutlined />,
          label: '财务报表'
        },
        {
          key: '/orders',
          icon: <ShoppingCartOutlined />,
          label: '订单查询'
        },
        {
          key: '/delivery',
          icon: <TruckOutlined />,
          label: '配送数据'
        }
      ];
    }

    return baseItems;
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenu: any[] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: user?.name
    },
    {
      key: 'role',
      icon: <SettingOutlined />,
      label: roleLabels[user?.role || 'store_manager']
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ];

  const notificationMenu: any[] = [
    {
      key: 'title',
      label: <strong>消息通知 ({unreadCount}条未读)</strong>,
      disabled: true
    },
    ...notifications.slice(0, 5).map(n => ({
      key: n._id,
      label: (
        <div onClick={() => navigate('/notifications')}>
          <div style={{ fontWeight: n.isRead ? 'normal' : 'bold' }}>{n.title}</div>
          <div style={{ color: '#999', fontSize: '12px' }}>{dayjs(n.createdAt).fromNow()}</div>
        </div>
      )
    })),
    { type: 'divider' },
    {
      key: 'all',
      label: (
        <Link to="/notifications" onClick={markAllAsRead}>
          查看全部并标记已读
        </Link>
      )
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        theme="dark"
        width={220}
      >
        <div className="logo">
          {collapsed ? '🍽️' : '中央厨房管理'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={getMenuItems()}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <div>
            <Button 
              type="text" 
              icon={collapsed ? <DashboardOutlined /> : <DashboardOutlined />}
              onClick={() => setCollapsed(!collapsed)}
            />
            <span style={{ marginLeft: '16px', fontSize: '16px', fontWeight: 500 }}>
              欢迎回来，{user?.name}！
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Dropdown 
              menu={{ items: notificationMenu }} 
              placement="bottomRight"
              trigger={['click']}
            >
              <Badge count={unreadCount} size="small">
                <Tooltip title="消息通知">
                  <Button type="text" icon={<BellOutlined style={{ fontSize: '18px' }} />} />
                </Tooltip>
              </Badge>
            </Dropdown>
            <Dropdown menu={{ items: userMenu }} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Avatar icon={<UserOutlined />} src={user?.avatar} />
                <span>{user?.name}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content className="page-container">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
