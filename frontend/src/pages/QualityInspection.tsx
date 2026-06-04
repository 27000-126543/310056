import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, DatePicker, message, Card, Empty, InputNumber, Select, Row, Col, Alert } from 'antd';
import { EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, ReloadOutlined, QrcodeOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { PurchaseOrder } from '../types';
import dayjs from 'dayjs';
import { generateBatchNo } from '../utils/generator';

const { Option } = Select;

const QualityInspection: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [inspectModal, setInspectModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState<number>(0);
  const [form] = Form.useForm();

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const response = await api.production.getPurchaseOrders();
      const pendingOrders = response.data.filter(o => 
        ['sent', 'confirmed', 'partial_arrived'].includes(o.status)
      );
      setOrders(pendingOrders);
    } catch (error) {
      message.error('加载采购订单失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInspect = (order: PurchaseOrder, itemIndex: number) => {
    setSelectedOrder(order);
    setSelectedItemIndex(itemIndex);
    const item = order.items[itemIndex];
    form.setFieldsValue({
      itemIndex,
      batchNo: generateBatchNo('MAT'),
      qualityStatus: 'qualified',
      productionDate: dayjs(),
      expiryDate: dayjs().add((item.materialId as any)?.shelfLife || 7, 'day'),
      quantity: item.quantity
    });
    setInspectModal(true);
  };

  const handleInspectSubmit = async (values: any) => {
    if (!selectedOrder) return;
    
    try {
      await api.production.qualityInspection(selectedOrder._id, {
        itemIndex: values.itemIndex,
        batchNo: values.batchNo,
        qualityStatus: values.qualityStatus,
        productionDate: values.productionDate.format('YYYY-MM-DD'),
        expiryDate: values.expiryDate.format('YYYY-MM-DD'),
        quantity: values.quantity
      });

      message.success(values.qualityStatus === 'qualified' ? '质检合格，已入库' : '质检不合格');
      setInspectModal(false);
      loadOrders();
    } catch (error) {
      message.error('质检处理失败');
    }
  };

  const columns = [
    {
      title: '采购单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '供应商',
      dataIndex: ['supplierId', 'name'],
      key: 'supplierName',
      render: (name: string, record: PurchaseOrder) => name || (record.supplierId as any)?.name
    },
    {
      title: '待检项',
      key: 'pendingItems',
      render: (_: any, record: PurchaseOrder) => {
        const pending = record.items.filter(i => !i.qualityStatus || i.qualityStatus === 'pending');
        return pending.length > 0 ? (
          <Tag color="orange">{pending.length} 项待检</Tag>
        ) : <Tag color="green">全部检验</Tag>;
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          sent: { color: 'blue', text: '已发送' },
          confirmed: { color: 'processing', text: '已确认待到货' },
          partial_arrived: { color: 'orange', text: '部分到货' },
          arrived: { color: 'success', text: '全部到货' }
        };
        const s = statusMap[status] || { color: 'default', text: status };
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: () => (
        <Button type="link" size="small">查看</Button>
      )
    }
  ];

  const getItemColumns = (order: PurchaseOrder) => [
    {
      title: '原材料名称',
      dataIndex: ['materialId', 'name'],
      key: 'name'
    },
    {
      title: '品牌规格',
      key: 'spec',
      render: (_: any, record: any) => `${record.materialId.brand} ${record.materialId.specification}`
    },
    {
      title: '采购数量',
      dataIndex: 'quantity',
      key: 'quantity'
    },
    {
      title: '质检状态',
      dataIndex: 'qualityStatus',
      key: 'qualityStatus',
      render: (status: string, record: any) => {
        if (!status || status === 'pending') {
          return <span className="quality-badge pending">待质检</span>;
        }
        return status === 'qualified' ? 
          <span className="quality-badge qualified">合格</span> :
          <span className="quality-badge unqualified">不合格</span>;
      }
    },
    {
      title: '批次号',
      dataIndex: 'batchNo',
      key: 'batchNo',
      render: (text: string) => text || '-'
    },
    {
      title: '到库日期',
      dataIndex: 'arriveDate',
      key: 'arriveDate',
      render: (date: string) => date ? dayjs(date).format('MM-DD') : '-'
    },
    {
      title: '质检员',
      dataIndex: ['inspectorId', 'name'],
      key: 'inspector',
      render: (name: string) => name || '-'
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: any, index: number) => (
        (!record.qualityStatus || record.qualityStatus === 'pending') && (
          <Button 
            type="primary" 
            size="small" 
            icon={<QrcodeOutlined />} 
            onClick={() => handleInspect(order, index)}
          >
            扫码质检
          </Button>
        )
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>质检管理</h2>
        <Button icon={<ReloadOutlined />} onClick={loadOrders} loading={loading}>
          刷新
        </Button>
      </div>

      <Card>
        {orders.length > 0 ? (
          <Table
            columns={columns}
            dataSource={orders}
            rowKey="_id"
            loading={loading}
            expandable={{
              expandedRowRender: (record) => (
                <Table
                  columns={getItemColumns(record)}
                  dataSource={record.items}
                  rowKey="materialId"
                  pagination={false}
                  size="small"
                />
              )
            }}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无待质检的采购订单" />
        )}
      </Card>

      <Modal
        title="原材料质检"
        open={inspectModal}
        onCancel={() => setInspectModal(false)}
        width={500}
        footer={null}
      >
        {selectedOrder && (
          <div>
            <Card size="small" style={{ marginBottom: '16px', background: '#f5f5f5' }}>
              <div className="detail-row">
                <span className="label">采购单号:</span>
                <span className="value">{selectedOrder.orderNo}</span>
              </div>
              <div className="detail-row">
                <span className="label">原材料:</span>
                <span className="value">
                  {(selectedOrder.items[selectedItemIndex].materialId as any)?.name}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">品牌规格:</span>
                <span className="value">
                  {(selectedOrder.items[selectedItemIndex].materialId as any)?.brand} 
                  {(selectedOrder.items[selectedItemIndex].materialId as any)?.specification}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">采购数量:</span>
                <span className="value">
                  {selectedOrder.items[selectedItemIndex].quantity}
                  {(selectedOrder.items[selectedItemIndex].materialId as any)?.unit}
                </span>
              </div>
            </Card>

            <Form form={form} layout="vertical" onFinish={handleInspectSubmit}>
              <Form.Item name="itemIndex" hidden><InputNumber /></Form.Item>

              <Form.Item
                name="batchNo"
                label="批次号"
                rules={[{ required: true, message: '请扫描或输入批次号' }]}
                extra="扫描原材料包装上的二维码自动生成批次号"
              >
                <Input prefix={<QrcodeOutlined />} placeholder="扫描或输入批次号" />
              </Form.Item>

              <Form.Item
                name="qualityStatus"
                label="质检结果"
                rules={[{ required: true, message: '请选择质检结果' }]}
              >
                <Select>
                  <Option value="qualified">
                    <Space><CheckCircleOutlined style={{ color: '#52c41a' }} /> 质检合格</Space>
                  </Option>
                  <Option value="unqualified">
                    <Space><CloseCircleOutlined style={{ color: '#ff4d4f' }} /> 质检不合格</Space>
                  </Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="quantity"
                label="实收数量"
                rules={[{ required: true, message: '请输入实收数量' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="productionDate"
                    label="生产日期"
                    rules={[{ required: true, message: '请选择生产日期' }]}
                  >
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="expiryDate"
                    label="保质期至"
                    rules={[{ required: true, message: '请选择保质期' }]}
                  >
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Alert
                message="质检说明"
                description="质检员扫码记录批次和保质期，检验合格后方可入库。系统自动更新原材料库存。"
                type="info"
                showIcon
                style={{ marginBottom: '16px' }}
              />

              <div style={{ textAlign: 'right' }}>
                <Space>
                  <Button onClick={() => setInspectModal(false)}>取消</Button>
                  <Button type="primary" htmlType="submit">确认质检结果</Button>
                </Space>
              </div>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default QualityInspection;
