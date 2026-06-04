import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Descriptions, message, Card, Empty, List, Input, Alert } from 'antd';
import { EyeOutlined, ReloadOutlined, CheckCircleOutlined, QrcodeOutlined, TruckOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { useAuthStore } from '../store';
import { DeliveryTask } from '../types';
import dayjs from 'dayjs';

const DeliveryTaskList: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<DeliveryTask[]>([]);
  const [detailModal, setDetailModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<DeliveryTask | null>(null);
  const [confirmModal, setConfirmModal] = useState(false);
  const [receiveCode, setReceiveCode] = useState('');

  useEffect(() => {
    loadTasks();
  }, [user]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const response = await api.delivery.getTasks();
      setTasks(response.data);
    } catch (error) {
      message.error('加载配送任务失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (task: DeliveryTask) => {
    setSelectedTask(task);
    setDetailModal(true);
  };

  const handleConfirmDelivery = (task: DeliveryTask) => {
    setSelectedTask(task);
    setReceiveCode('');
    setConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    if (!selectedTask) return;
    
    try {
      await api.delivery.confirmDelivery(selectedTask._id);
      message.success('收货确认成功，库存已更新');
      setConfirmModal(false);
      loadTasks();
    } catch (error) {
      message.error('收货确认失败');
    }
  };

  const columns = [
    {
      title: '任务号',
      dataIndex: 'taskNo',
      key: 'taskNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '门店',
      dataIndex: ['storeId', 'name'],
      key: 'storeName',
      render: (name: string, record: DeliveryTask) => name || (record.storeId as any)?.name
    },
    {
      title: '关联订单',
      dataIndex: ['storeOrderId', 'orderNo'],
      key: 'orderNo',
      render: (text: string) => text || '-'
    },
    {
      title: '配送路线',
      dataIndex: ['routeId', 'routeNo'],
      key: 'routeNo',
      render: (text: string) => text || '-'
    },
    {
      title: '司机',
      dataIndex: ['routeId', 'driverId', 'name'],
      key: 'driverName',
      render: (name: string) => name || '-'
    },
    {
      title: '商品数量',
      key: 'itemCount',
      render: (_: any, record: DeliveryTask) => {
        const total = record.items.reduce((sum, item) => sum + item.quantity, 0);
        return `${record.items.length}种，共${total}份`;
      }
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
      title: '送达时间',
      dataIndex: 'deliveredAt',
      key: 'deliveredAt',
      render: (date: string) => date ? dayjs(date).format('MM-DD HH:mm') : '-'
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_: any, record: DeliveryTask) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {user?.role === 'store_manager' && record.status === 'loaded' && (
            <Button 
              type="primary" 
              size="small" 
              icon={<CheckCircleOutlined />} 
              onClick={() => handleConfirmDelivery(record)}
            >
              确认收货
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>配送任务</h2>
        <Button icon={<ReloadOutlined />} onClick={loadTasks} loading={loading}>
          刷新
        </Button>
      </div>

      <Card>
        {tasks.length > 0 ? (
          <Table
            columns={columns}
            dataSource={tasks}
            rowKey="_id"
            loading={loading}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条配送任务`
            }}
          />
        ) : (
          <Empty description="暂无配送任务" />
        )}
      </Card>

      <Modal
        title="配送任务详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={null}
        width={700}
      >
        {selectedTask && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="任务号">{selectedTask.taskNo}</Descriptions.Item>
              <Descriptions.Item label="门店">
                {(selectedTask.storeId as any)?.name}
              </Descriptions.Item>
              <Descriptions.Item label="门店地址">
                {(selectedTask.storeId as any)?.address}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">
                {(selectedTask.storeId as any)?.phone}
              </Descriptions.Item>
              <Descriptions.Item label="关联订单">
                {(selectedTask.storeOrderId as any)?.orderNo}
              </Descriptions.Item>
              <Descriptions.Item label="配送路线">
                {(selectedTask.routeId as any)?.routeNo}
              </Descriptions.Item>
              <Descriptions.Item label="司机">
                {(selectedTask.routeId as any)?.driverId?.name}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{selectedTask.status}</Tag>
              </Descriptions.Item>
              {selectedTask.loadedAt && (
                <Descriptions.Item label="装车时间">
                  {dayjs(selectedTask.loadedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {selectedTask.deliveredAt && (
                <Descriptions.Item label="送达时间">
                  {dayjs(selectedTask.deliveredAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
            </Descriptions>

            <h4 style={{ marginBottom: '12px' }}>配送商品明细</h4>
            <List
              size="small"
              bordered
              dataSource={selectedTask.items}
              renderItem={(item) => (
                <List.Item>
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space>
                      <span style={{ fontWeight: 500 }}>{(item.dishId as any).name}</span>
                      <Tag color="blue">批次: {item.batchNo}</Tag>
                    </Space>
                    <span>x {item.quantity} {(item.dishId as any).unit}</span>
                  </Space>
                </List.Item>
              )}
            />
          </div>
        )}
      </Modal>

      <Modal
        title="扫码确认收货"
        open={confirmModal}
        onCancel={() => setConfirmModal(false)}
        width={500}
        footer={null}
      >
        {selectedTask && (
          <div>
            <Card size="small" style={{ marginBottom: '16px', background: '#f5f5f5' }}>
              <div className="detail-row">
                <span className="label">任务号:</span>
                <span className="value">{selectedTask.taskNo}</span>
              </div>
              <div className="detail-row">
                <span className="label">门店:</span>
                <span className="value">{(selectedTask.storeId as any)?.name}</span>
              </div>
              <div className="detail-row">
                <span className="label">商品:</span>
                <span className="value">{selectedTask.items.length}种，共{selectedTask.items.reduce((sum, i) => sum + i.quantity, 0)}份</span>
              </div>
            </Card>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <QrcodeOutlined style={{ fontSize: '80px', color: '#1677ff' }} />
              <p style={{ marginTop: '8px', color: '#999' }}>请扫描配送商品上的二维码</p>
            </div>

            <Input
              prefix={<TruckOutlined />}
              placeholder="或手动输入批次号确认"
              value={receiveCode}
              onChange={(e) => setReceiveCode(e.target.value)}
              style={{ marginBottom: '16px' }}
              size="large"
            />

            <Alert
              message="收货确认说明"
              description="收货确认后，系统自动更新门店库存并触发财务结算。请确认商品数量和质量无误。"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />

            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={() => setConfirmModal(false)}>取消</Button>
                <Button 
                  type="primary" 
                  size="large"
                  icon={<CheckCircleOutlined />}
                  onClick={handleConfirmSubmit}
                >
                  确认收货
                </Button>
              </Space>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DeliveryTaskList;
