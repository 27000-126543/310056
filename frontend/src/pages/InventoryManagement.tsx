import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Card, Select, DatePicker, message, Empty, Input, Row, Col, Statistic, Progress } from 'antd';
import { ReloadOutlined, SearchOutlined, WarningOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { InventoryItem } from '../types';
import dayjs from 'dayjs';
import { useAuthStore } from '../store';

const { Option } = Select;
const { RangePicker } = DatePicker;

const InventoryManagement: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    loadInventory();
  }, [typeFilter, statusFilter, user]);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (typeFilter) params.type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      
      const response = await api.production.getInventory(params);
      
      let data = response.data;
      if (user?.role === 'store_manager' && user.storeId) {
        data = data.filter(item => item.location.includes(user.storeId!));
      }
      
      if (searchText) {
        const lowerSearch = searchText.toLowerCase();
        data = data.filter(item => 
          (item.itemInfo as any)?.name?.toLowerCase().includes(lowerSearch) ||
          item.batchNo.toLowerCase().includes(lowerSearch)
        );
      }
      
      setInventory(data);
    } catch (error) {
      message.error('加载库存失败');
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: inventory.length,
    normal: inventory.filter(i => i.status === 'normal').length,
    expiring: inventory.filter(i => i.status === 'expiring').length,
    expired: inventory.filter(i => i.status === 'expired').length
  };

  const columns = [
    {
      title: '库存类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const typeMap: Record<string, { color: string; text: string }> = {
          material: { color: 'blue', text: '原材料' },
          semi_product: { color: 'orange', text: '半成品' },
          product: { color: 'green', text: '成品' }
        };
        const t = typeMap[type] || typeMap.material;
        return <Tag color={t.color}>{t.text}</Tag>;
      }
    },
    {
      title: '名称',
      key: 'name',
      render: (_: any, record: InventoryItem) => {
        const info = record.itemInfo as any;
        return (
          <div>
            <div style={{ fontWeight: 500 }}>{info?.name || '-'}</div>
            <div style={{ color: '#999', fontSize: '12px' }}>{info?.code || '-'}</div>
          </div>
        );
      }
    },
    {
      title: '批次号',
      dataIndex: 'batchNo',
      key: 'batchNo',
      width: 180,
      render: (text: string) => <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{text}</span>
    },
    {
      title: '库存数量',
      dataIndex: 'quantity',
      key: 'quantity',
      render: (value: number, record: InventoryItem) => `${value} ${record.unit}`
    },
    {
      title: '生产日期',
      dataIndex: 'productionDate',
      key: 'productionDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '保质期至',
      dataIndex: 'expiryDate',
      key: 'expiryDate',
      render: (date: string, record: InventoryItem) => {
        const expiry = dayjs(date);
        const now = dayjs();
        const daysLeft = expiry.diff(now, 'day');
        
        let color = 'inherit';
        let icon = null;
        
        if (daysLeft <= 0) {
          color = '#ff4d4f';
          icon = <WarningOutlined style={{ color: '#ff4d4f' }} />;
        } else if (daysLeft <= 7) {
          color = '#faad14';
          icon = <ClockCircleOutlined style={{ color: '#faad14' }} />;
        } else {
          icon = <CheckCircleOutlined style={{ color: '#52c41a' }} />;
        }
        
        return (
          <div style={{ color }}>
            <Space>{icon}{expiry.format('YYYY-MM-DD')}</Space>
            <div style={{ fontSize: '12px' }}>
              {daysLeft > 0 ? `剩余 ${daysLeft} 天` : <span style={{ color: '#ff4d4f' }}>已过期</span>}
            </div>
          </div>
        );
      }
    },
    {
      title: '存放位置',
      dataIndex: 'location',
      key: 'location'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          normal: { color: 'green', text: '正常' },
          expiring: { color: 'orange', text: '临期' },
          expired: { color: 'red', text: '已过期' }
        };
        const s = statusMap[status] || statusMap.normal;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>库存管理</h2>
        <Button icon={<ReloadOutlined />} onClick={loadInventory} loading={loading}>
          刷新
        </Button>
      </div>

      <Card style={{ marginBottom: '16px' }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="库存总数"
                value={stats.total}
                valueStyle={{ color: '#1677ff' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="正常"
                value={stats.normal}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="临期"
                value={stats.expiring}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="已过期"
                value={stats.expired}
                valueStyle={{ color: '#ff4d4f' }}
              />
            </Card>
          </Col>
        </Row>
      </Card>

      <Card style={{ marginBottom: '16px' }}>
        <Space wrap>
          <Input
            placeholder="搜索名称/批次号"
            prefix={<SearchOutlined />}
            style={{ width: 200 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onPressEnter={loadInventory}
          />
          <Select
            placeholder="库存类型"
            style={{ width: 150 }}
            allowClear
            value={typeFilter || undefined}
            onChange={setTypeFilter}
          >
            <Option value="material">原材料</Option>
            <Option value="semi_product">半成品</Option>
            <Option value="product">成品</Option>
          </Select>
          <Select
            placeholder="状态"
            style={{ width: 150 }}
            allowClear
            value={statusFilter || undefined}
            onChange={setStatusFilter}
          >
            <Option value="normal">正常</Option>
            <Option value="expiring">临期</Option>
            <Option value="expired">已过期</Option>
          </Select>
          <Button onClick={loadInventory} type="primary">查询</Button>
          <Button onClick={() => { setTypeFilter(''); setStatusFilter(''); setSearchText(''); }}>重置</Button>
        </Space>
      </Card>

      <Card>
        {inventory.length > 0 ? (
          <Table
            columns={columns}
            dataSource={inventory}
            rowKey="_id"
            loading={loading}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条库存记录`
            }}
          />
        ) : (
          <Empty description="暂无库存记录" />
        )}
      </Card>
    </div>
  );
};

export default InventoryManagement;
