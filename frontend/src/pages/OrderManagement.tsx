import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Descriptions, DatePicker, Select, message, Empty, Card } from 'antd';
import { PlusOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store';
import { StoreOrder, orderStatusLabels, orderStatusColors } from '../types';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

const OrderManagement: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [detailModal, setDetailModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  useEffect(() => {
    loadOrders();
  }, [user, statusFilter, dateRange]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (dateRange) {
        params.startDate = dateRange[0].format('YYYY-MM-DD');
        params.endDate = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.orders.getOrders(params);
      setOrders(response.data);
    } catch (error) {
      message.error('加载订单列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (order: StoreOrder) => {
    try {
      const response = await api.orders.getOrder(order._id);
      setSelectedOrder(response.data);
      setDetailModal(true);
    } catch (error) {
      message.error('加载订单详情失败');
    }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await api.orders.updateOrderStatus(orderId, status);
      message.success('状态更新成功');
      loadOrders();
    } catch (error) {
      message.error('状态更新失败');
    }
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '门店',
      dataIndex: ['storeId', 'name'],
      key: 'storeName',
      render: (name: string, record: StoreOrder) => (
        <div>
          <div>{name || (record.storeId as any)?.name}</div>
          <div style={{ color: '#999', fontSize: '12px' }}>
            {(record.storeId as any)?.code}
          </div>
        </div>
      )
    },
    {
      title: '商品数量',
      key: 'itemCount',
      render: (_: any, record: StoreOrder) => {
        const total = record.items.reduce((sum, item) => sum + item.quantity, 0);
        return `${record.items.length}种菜品，共${total}份`;
      }
    },
    {
      title: '订单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (value: number) => <strong>¥{value.toFixed(2)}</strong>
    },
    {
      title: '配送日期',
      dataIndex: 'deliveryDate',
      key: 'deliveryDate',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: StoreOrder['status']) => (
        <Tag color={orderStatusColors[status]}>
          {orderStatusLabels[status]}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_: any, record: StoreOrder) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {user?.role === 'production' && record.status === 'confirmed' && (
            <Button type="link" size="small" onClick={() => handleUpdateStatus(record._id, 'producing')}>
              开始生产
            </Button>
          )}
          {user?.role === 'logistics' && record.status === 'producing' && (
            <Button type="link" size="small" onClick={() => handleUpdateStatus(record._id, 'shipped')}>
              安排发货
            </Button>
          )}
          {user?.role === 'finance' && record.status === 'delivered' && (
            <Button type="link" size="small" onClick={() => handleUpdateStatus(record._id, 'completed')}>
              完成结算
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>订单管理</h2>
        <Space>
          {user?.role === 'store_manager' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/orders/create')}>
              创建订单
            </Button>
          )}
          <Button icon={<ReloadOutlined />} onClick={loadOrders} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Card style={{ marginBottom: '16px' }}>
        <Space wrap>
          <Select
            placeholder="订单状态"
            style={{ width: 150 }}
            allowClear
            value={statusFilter || undefined}
            onChange={setStatusFilter}
          >
            {Object.entries(orderStatusLabels).map(([value, label]) => (
              <Option key={value} value={value}>{label}</Option>
            ))}
          </Select>
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] | null)}
          />
          <Button onClick={() => { setStatusFilter(''); setDateRange(null); }}>重置</Button>
        </Space>
      </Card>

      <Card>
        {orders.length > 0 ? (
          <Table
            columns={columns}
            dataSource={orders}
            rowKey="_id"
            loading={loading}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条订单`
            }}
          />
        ) : (
          <Empty description="暂无订单" />
        )}
      </Card>

      <Modal
        title="订单详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={null}
        width={800}
      >
        {selectedOrder && (
          <div>
            <Descriptions bordered column={2} size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="订单号">{selectedOrder.orderNo}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={orderStatusColors[selectedOrder.status]}>
                  {orderStatusLabels[selectedOrder.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="门店">
                {(selectedOrder.storeId as any)?.name}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">
                {(selectedOrder.storeId as any)?.phone}
              </Descriptions.Item>
              <Descriptions.Item label="配送地址">
                {(selectedOrder.storeId as any)?.address}
              </Descriptions.Item>
              <Descriptions.Item label="配送日期">
                {dayjs(selectedOrder.deliveryDate).format('YYYY-MM-DD')}
              </Descriptions.Item>
              <Descriptions.Item label="订单金额" span={2}>
                <strong style={{ color: '#f5222d', fontSize: '18px' }}>
                  ¥{selectedOrder.totalAmount.toFixed(2)}
                </strong>
              </Descriptions.Item>
              {selectedOrder.remark && (
                <Descriptions.Item label="备注" span={2}>
                  {selectedOrder.remark}
                </Descriptions.Item>
              )}
            </Descriptions>

            <h4 style={{ marginBottom: '12px' }}>商品明细</h4>
            <Table
              size="small"
              columns={[
                { title: '菜品名称', dataIndex: ['dishId', 'name'], key: 'name' },
                { title: '菜品编码', dataIndex: ['dishId', 'code'], key: 'code' },
                { title: '单价', dataIndex: 'price', key: 'price', render: (v: number) => `¥${v.toFixed(2)}` },
                { title: '数量', dataIndex: 'quantity', key: 'quantity' },
                { title: '小计', key: 'subtotal', render: (_: any, record: any) => `¥${(record.price * record.quantity).toFixed(2)}` }
              ]}
              dataSource={selectedOrder.items}
              rowKey="dishId"
              pagination={false}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OrderManagement;
