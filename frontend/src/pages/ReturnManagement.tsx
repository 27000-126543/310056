import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Descriptions, message, Card, Empty, Select, DatePicker, Row, Col, Alert, List, Progress } from 'antd';
import { EyeOutlined, ReloadOutlined, CheckOutlined, CloseOutlined, SyncOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store';
import { ReturnRequest } from '../types';
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

const ReturnManagement: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [detailModal, setDetailModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<ReturnRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    loadReturns();
  }, [user, statusFilter]);

  const loadReturns = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      
      const response = await api.delivery.getReturns(params);
      setReturns(response.data);
    } catch (error) {
      message.error('加载退货申请失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (returnReq: ReturnRequest) => {
    try {
      const response = await api.delivery.getReturn(returnReq._id);
      setSelectedReturn(response.data);
      setDetailModal(true);
    } catch (error) {
      message.error('加载退货详情失败');
    }
  };

  const handleProcess = async (returnReq: ReturnRequest, action: 'accept' | 'reject') => {
    try {
      await api.delivery.processReturn(returnReq._id, action);
      message.success(action === 'accept' ? '已接受退货' : '已拒绝退货');
      loadReturns();
    } catch (error) {
      message.error('处理退货失败');
    }
  };

  const columns = [
    {
      title: '申请单号',
      dataIndex: 'requestNo',
      key: 'requestNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '门店',
      dataIndex: ['storeId', 'name'],
      key: 'storeName',
      render: (name: string, record: ReturnRequest) => name || (record.storeId as any)?.name
    },
    {
      title: '关联订单',
      dataIndex: ['storeOrderId', 'orderNo'],
      key: 'orderNo',
      render: (text: string) => text || '-'
    },
    {
      title: '退货数量',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      render: (value: number) => `${value} 份`
    },
    {
      title: '系统判定',
      key: 'autoDecision',
      render: (_: any, record: ReturnRequest) => (
        <Space>
          <Tag color={record.autoDecision === 'accepted' ? 'green' : 'red'}>
            {record.autoDecision === 'accepted' ? '建议接受' : '建议拒绝'}
          </Tag>
          <Tag color="blue">保质期剩余 {Math.round(record.expiryRatio * 100)}%</Tag>
        </Space>
      )
    },
    {
      title: '处理结果',
      dataIndex: 'resolution',
      key: 'resolution',
      render: (value: string) => {
        if (!value) return '-';
        const map: Record<string, { color: string; icon: any; text: string }> = {
          redelivery: { color: 'blue', icon: <SyncOutlined />, text: '重新配送' },
          scrap: { color: 'red', icon: <DeleteOutlined />, text: '报废处理' }
        };
        const r = map[value] || map.scrap;
        return <Tag color={r.color}>{r.icon} {r.text}</Tag>;
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          pending: { color: 'orange', text: '待处理' },
          accepted: { color: 'processing', text: '已接受' },
          rejected: { color: 'red', text: '已拒绝' },
          resolved: { color: 'green', text: '已处理' }
        };
        const s = statusMap[status] || statusMap.pending;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      render: (_: any, record: ReturnRequest) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {(user?.role === 'logistics' || user?.role === 'production') && record.status === 'pending' && (
            <>
              <Button 
                type="link" 
                size="small" 
                icon={<CheckOutlined />} 
                onClick={() => handleProcess(record, 'accept')}
              >
                接受
              </Button>
              <Button 
                type="link" 
                size="small" 
                danger
                icon={<CloseOutlined />} 
                onClick={() => handleProcess(record, 'reject')}
              >
                拒绝
              </Button>
            </>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>退货管理</h2>
        <Space>
          {user?.role === 'store_manager' && (
            <Button type="primary" onClick={() => navigate('/returns/create')}>
              申请退货
            </Button>
          )}
          <Button icon={<ReloadOutlined />} onClick={loadReturns} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Card style={{ marginBottom: '16px' }}>
        <Alert
          message="智能退货判定说明"
          description="系统根据商品保质期剩余比例和损耗类型自动判定是否接受退货。保质期剩余不足30%或质量问题自动接受退货。"
          type="info"
          showIcon
        />
      </Card>

      <Card style={{ marginBottom: '16px' }}>
        <Space wrap>
          <Select
            placeholder="处理状态"
            style={{ width: 150 }}
            allowClear
            value={statusFilter || undefined}
            onChange={setStatusFilter}
          >
            <Option value="pending">待处理</Option>
            <Option value="accepted">已接受</Option>
            <Option value="rejected">已拒绝</Option>
            <Option value="resolved">已处理</Option>
          </Select>
          <Button onClick={() => setStatusFilter('')}>重置</Button>
        </Space>
      </Card>

      <Card>
        {returns.length > 0 ? (
          <Table
            columns={columns}
            dataSource={returns}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无退货申请" />
        )}
      </Card>

      <Modal
        title="退货申请详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        width={700}
        footer={null}
      >
        {selectedReturn && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="申请单号">{selectedReturn.requestNo}</Descriptions.Item>
              <Descriptions.Item label="门店">
                {(selectedReturn.storeId as any)?.name}
              </Descriptions.Item>
              <Descriptions.Item label="关联订单">
                {(selectedReturn.storeOrderId as any)?.orderNo}
              </Descriptions.Item>
              <Descriptions.Item label="退货数量">{selectedReturn.totalQuantity} 份</Descriptions.Item>
              <Descriptions.Item label="系统判定">
                <Tag color={selectedReturn.autoDecision === 'accepted' ? 'green' : 'red'}>
                  {selectedReturn.autoDecision === 'accepted' ? '建议接受' : '建议拒绝'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="判定理由">
                {selectedReturn.autoDecisionReason}
              </Descriptions.Item>
              <Descriptions.Item label="保质期剩余">
                <Progress 
                  percent={Math.round(selectedReturn.expiryRatio * 100)} 
                  size="small"
                  status={selectedReturn.expiryRatio < 0.3 ? 'exception' : 'active'}
                />
              </Descriptions.Item>
              <Descriptions.Item label="损耗类型">{selectedReturn.lossType}</Descriptions.Item>
              <Descriptions.Item label="处理方案">
                {selectedReturn.resolution === 'redelivery' ? '重新配送' : 
                 selectedReturn.resolution === 'scrap' ? '报废处理' : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{selectedReturn.status}</Tag>
              </Descriptions.Item>
            </Descriptions>

            <h4 style={{ marginBottom: '12px' }}>退货商品明细</h4>
            <List
              size="small"
              bordered
              dataSource={selectedReturn.items}
              renderItem={(item) => (
                <List.Item>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                      <Space>
                        <span style={{ fontWeight: 500 }}>{(item.dishId as any).name}</span>
                        <Tag color="blue">批次: {item.batchNo}</Tag>
                        <Tag>数量: {item.quantity}</Tag>
                      </Space>
                    </Space>
                    <div style={{ color: '#666', fontSize: '13px' }}>
                      退货原因: {item.reason}
                    </div>
                    {item.photos && item.photos.length > 0 && (
                      <div className="upload-preview">
                        {item.photos.map((photo, idx) => (
                          <img key={idx} src={`http://localhost:3001/${photo}`} alt={`凭证${idx + 1}`} />
                        ))}
                      </div>
                    )}
                  </Space>
                </List.Item>
              )}
            />

            {(user?.role === 'logistics' || user?.role === 'production') && selectedReturn.status === 'pending' && (
              <div style={{ marginTop: '16px', textAlign: 'right' }}>
                <Space>
                  <Button 
                    danger 
                    icon={<CloseOutlined />}
                    onClick={() => { handleProcess(selectedReturn, 'reject'); setDetailModal(false); }}
                  >
                    拒绝退货
                  </Button>
                  <Button 
                    type="primary" 
                    icon={<CheckOutlined />}
                    onClick={() => { handleProcess(selectedReturn, 'accept'); setDetailModal(false); }}
                  >
                    接受退货
                  </Button>
                </Space>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ReturnManagement;
