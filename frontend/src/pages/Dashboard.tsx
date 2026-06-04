import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, message, Progress, Empty, Button } from 'antd';
import {
  ShoppingCartOutlined,
  ProductOutlined,
  TruckOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { useAuthStore } from '../store';
import { api } from '../services/api';
import { StoreOrder, ProductionPlan, DeliveryTask, orderStatusLabels, orderStatusColors } from '../types';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    orders: 0,
    production: 0,
    delivery: 0,
    pending: 0
  });
  const [recentOrders, setRecentOrders] = useState<StoreOrder[]>([]);
  const [productionPlans, setProductionPlans] = useState<ProductionPlan[]>([]);
  const [deliveryTasks, setDeliveryTasks] = useState<DeliveryTask[]>([]);
  const [salesChart, setSalesChart] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [ordersRes, plansRes, tasksRes] = await Promise.all([
        api.orders.getOrders(),
        api.production.getPlans(),
        api.delivery.getTasks()
      ]);

      const orders = ordersRes.data;
      const plans = plansRes.data;
      const tasks = tasksRes.data;

      let orderCount = orders.length;
      let productionCount = plans.filter(p => p.status === 'in_progress').length;
      let deliveryCount = tasks.filter(t => t.status === 'loaded' || t.status === 'pending').length;
      let pendingCount = tasks.filter(t => t.status === 'pending').length;

      if (user?.role === 'store_manager') {
        orderCount = orders.filter(o => o.storeId?._id === user.storeId).length;
        pendingCount = tasks.filter(t => t.storeId?._id === user.storeId && t.status === 'pending').length;
      }

      if (user?.role === 'production') {
        productionCount = plans.filter(p => p.status === 'in_progress').length;
      }

      if (user?.role === 'logistics') {
        deliveryCount = tasks.filter(t => t.status === 'loaded' || t.status === 'pending').length;
      }

      setStats({
        orders: orderCount,
        production: productionCount,
        delivery: deliveryCount,
        pending: pendingCount
      });

      setRecentOrders(orders.slice(0, 5));
      setProductionPlans(plans.slice(0, 5));
      setDeliveryTasks(tasks.slice(0, 5));

      const chartData = [];
      for (let i = 6; i >= 0; i--) {
        const date = dayjs().subtract(i, 'day');
        const dayOrders = orders.filter(o => 
          dayjs(o.createdAt).isSame(date, 'day')
        );
        const totalAmount = dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
        chartData.push({
          date: date.format('MM-DD'),
          订单数: dayOrders.length,
          销售额: totalAmount
        });
      }
      setSalesChart(chartData);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const orderColumns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
    { 
      title: '门店', 
      dataIndex: ['storeId', 'name'], 
      key: 'storeName',
      render: (name: string) => name || '-'
    },
    { title: '金额', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => `¥${v.toFixed(2)}` },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={orderStatusColors[status as keyof typeof orderStatusColors]}>
          {orderStatusLabels[status as keyof typeof orderStatusLabels]}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('MM-DD HH:mm')
    }
  ];

  const deliveryColumns = [
    { title: '任务号', dataIndex: 'taskNo', key: 'taskNo' },
    { 
      title: '门店', 
      dataIndex: ['storeId', 'name'], 
      key: 'storeName',
      render: (name: string) => name || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          pending: { color: 'orange', text: '待配送' },
          loaded: { color: 'blue', text: '已装车' },
          delivered: { color: 'green', text: '已送达' },
          returned: { color: 'red', text: '已退回' }
        };
        const s = statusMap[status] || statusMap.pending;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '预计送达',
      dataIndex: ['routeId', 'totalEstimatedTime'],
      key: 'eta',
      render: (time: number) => time ? `${time}分钟` : '-'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>工作台</h2>
        <div>
          <span style={{ color: '#999', marginRight: '16px' }}>
            {dayjs().format('YYYY年MM月DD日 dddd')}
          </span>
          <Button onClick={loadDashboardData} loading={loading}>刷新</Button>
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="今日订单"
              value={stats.orders}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="生产中"
              value={stats.production}
              prefix={<ProductOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="配送中"
              value={stats.delivery}
              prefix={<TruckOutlined />}
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="待处理"
              value={stats.pending}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card 
            title="近期订单" 
            extra={<Button type="link" onClick={() => navigate('/orders')}>查看全部</Button>}
          >
            {recentOrders.length > 0 ? (
              <Table
                columns={orderColumns}
                dataSource={recentOrders}
                rowKey="_id"
                pagination={false}
                size="small"
              />
            ) : (
              <Empty description="暂无订单" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="销售趋势">
            <div style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="订单数" stroke="#1677ff" strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="销售额" stroke="#52c41a" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {(user?.role === 'logistics' || user?.role === 'store_manager') && (
        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
          <Col xs={24}>
            <Card 
              title="配送任务"
              extra={<Button type="link" onClick={() => navigate('/delivery/tasks')}>查看全部</Button>}
            >
              {deliveryTasks.length > 0 ? (
                <Table
                  columns={deliveryColumns}
                  dataSource={deliveryTasks}
                  rowKey="_id"
                  pagination={false}
                  size="small"
                />
              ) : (
                <Empty description="暂无配送任务" />
              )}
            </Card>
          </Col>
        </Row>
      )}

      {user?.role === 'production' && (
        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
          <Col xs={24}>
            <Card 
              title="生产计划"
              extra={<Button type="link" onClick={() => navigate('/production')}>查看全部</Button>}
            >
              {productionPlans.length > 0 ? (
                <Table
                  columns={[
                    { title: '计划号', dataIndex: 'planNo', key: 'planNo' },
                    { title: '计划日期', dataIndex: 'planDate', key: 'planDate', render: (d: string) => dayjs(d).format('YYYY-MM-DD') },
                    { title: '菜品数量', dataIndex: 'items', key: 'count', render: (items: any[]) => items.length },
                    {
                      title: '进度',
                      key: 'progress',
                      render: (_: any, record: ProductionPlan) => {
                        const completed = record.items.filter(i => i.status === 'completed').length;
                        const total = record.items.length;
                        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
                        return (
                          <Progress percent={percent} size="small" />
                        );
                      }
                    },
                    {
                      title: '状态',
                      dataIndex: 'status',
                      key: 'status',
                      render: (status: string) => {
                        const statusMap: Record<string, { color: string; text: string }> = {
                          pending: { color: 'default', text: '待开始' },
                          in_progress: { color: 'processing', text: '进行中' },
                          completed: { color: 'success', text: '已完成' }
                        };
                        const s = statusMap[status] || statusMap.pending;
                        return <Tag color={s.color}>{s.text}</Tag>;
                      }
                    }
                  ]}
                  dataSource={productionPlans}
                  rowKey="_id"
                  pagination={false}
                  size="small"
                />
              ) : (
                <Empty description="暂无生产计划" />
              )}
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default Dashboard;
