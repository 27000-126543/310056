import React, { useState, useEffect } from 'react';
import { List, Button, Space, Tag, Card, Empty, Select, Badge, message, Tabs, Divider, Descriptions, Alert } from 'antd';
import { CheckOutlined, CheckCircleOutlined, ReadOutlined, EyeOutlined, BellOutlined, ShoppingCartOutlined, SafetyOutlined, ProductOutlined, TruckOutlined, RollbackOutlined, PieChartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useNotificationStore } from '../store';
import { Notification } from '../types';
import dayjs from 'dayjs';

const { Option } = Select;
const { TabPane } = Tabs;

const NotificationCenter: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead, fetchUnreadCount } = useNotificationStore();
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    loadNotifications();
  }, [typeFilter, activeTab]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (activeTab === 'unread') params.isRead = false;
      if (typeFilter) params.type = typeFilter;
      
      await fetchNotifications();
    } catch (error) {
      message.error('加载通知失败');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await markAsRead(id);
      message.success('已标记为已读');
    } catch (error) {
      message.error('标记失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      message.success('全部已标记为已读');
    } catch (error) {
      message.error('标记失败');
    }
  };

  const getTypeIcon = (type: string) => {
    const iconMap: Record<string, any> = {
      order: <ShoppingCartOutlined />,
      quality: <SafetyOutlined />,
      production: <ProductOutlined />,
      delivery: <TruckOutlined />,
      return: <RollbackOutlined />,
      finance: <PieChartOutlined />
    };
    return iconMap[type] || <BellOutlined />;
  };

  const getTypeColor = (type: string) => {
    const colorMap: Record<string, string> = {
      order: 'blue',
      quality: 'orange',
      production: 'cyan',
      delivery: 'green',
      return: 'red',
      finance: 'purple'
    };
    return colorMap[type] || 'default';
  };

  const getTypeLabel = (type: string) => {
    const labelMap: Record<string, string> = {
      order: '订单',
      quality: '质检',
      production: '生产',
      delivery: '配送',
      return: '退货',
      finance: '财务'
    };
    return labelMap[type] || type;
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread' && n.isRead) return false;
    if (typeFilter && n.type !== typeFilter) return false;
    return true;
  });

  const handleViewDetail = (notification: Notification) => {
    handleMarkAsRead(notification._id);
    
    const routeMap: Record<string, string> = {
      StoreOrder: '/orders',
      ProductionPlan: '/production',
      PurchaseOrder: '/purchase',
      DeliveryRoute: '/delivery',
      DeliveryTask: '/delivery/tasks',
      ReturnRequest: '/returns',
      FinanceReport: '/finance'
    };

    const route = routeMap[notification.relatedType];
    if (route) {
      navigate(route);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>消息中心</h2>
        <Space>
          <Badge count={unreadCount}>
            <span>未读: {unreadCount} 条</span>
          </Badge>
          <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleMarkAllAsRead}>
            全部已读
          </Button>
        </Space>
      </div>

      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab={`全部 (${notifications.length})`} key="all" />
          <TabPane tab={`未读 (${unreadCount})`} key="unread" />
        </Tabs>

        <div style={{ marginBottom: '16px' }}>
          <Space wrap>
            <Select
              placeholder="消息类型"
              style={{ width: 150 }}
              allowClear
              value={typeFilter || undefined}
              onChange={setTypeFilter}
            >
              <Option value="order">订单</Option>
              <Option value="quality">质检</Option>
              <Option value="production">生产</Option>
              <Option value="delivery">配送</Option>
              <Option value="return">退货</Option>
              <Option value="finance">财务</Option>
            </Select>
            <Button onClick={loadNotifications}>刷新</Button>
          </Space>
        </div>

        <Alert
          message="实时通知说明"
          description="所有下单、质检、生产完成、配送出发和退货处理时，系统都要推送实时消息提醒相关人员查看详情并下载凭证。"
          type="info"
          showIcon
          style={{ marginBottom: '16px' }}
        />

        {filteredNotifications.length > 0 ? (
          <List
            itemLayout="vertical"
            dataSource={filteredNotifications}
            loading={loading}
            renderItem={(item) => (
              <List.Item
                className={`notification-item ${!item.isRead ? 'unread' : ''}`}
                onClick={() => handleViewDetail(item)}
                actions={[
                  !item.isRead && (
                    <Button 
                      type="text" 
                      size="small" 
                      icon={<CheckOutlined />}
                      onClick={(e) => { e.stopPropagation(); handleMarkAsRead(item._id); }}
                    >
                      标记已读
                    </Button>
                  ),
                  item.attachmentUrl && (
                    <Button type="text" size="small" icon={<EyeOutlined />}>
                      查看凭证
                    </Button>
                  )
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Badge dot={!item.isRead}>
                      <div style={{ 
                        width: '48px', 
                        height: '48px', 
                        borderRadius: '50%', 
                        background: `var(--ant-${getTypeColor(item.type)}-1)`,
                        color: `var(--ant-${getTypeColor(item.type)}-6)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px'
                      }}>
                        {getTypeIcon(item.type)}
                      </div>
                    </Badge>
                  }
                  title={
                    <Space>
                      <span style={{ fontWeight: item.isRead ? 'normal' : 500 }}>{item.title}</span>
                      <Tag color={getTypeColor(item.type)}>{getTypeLabel(item.type)}</Tag>
                    </Space>
                  }
                  description={
                    <div>
                      <div style={{ color: '#666', marginBottom: '4px' }}>{item.content}</div>
                      <div className="time">{dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}</div>
                    </div>
                  }
                />
              </List.Item>
            )}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条消息`
            }}
          />
        ) : (
          <Empty description="暂无消息" />
        )}
      </Card>
    </div>
  );
};

export default NotificationCenter;
