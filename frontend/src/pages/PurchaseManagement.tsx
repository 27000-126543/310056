import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Select, message, Card, Descriptions, Empty, InputNumber, Alert } from 'antd';
import { EyeOutlined, CheckOutlined, ReloadOutlined, FileTextOutlined, SendOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';
import { PurchaseOrder, MaterialRequirement } from '../types';
import dayjs from 'dayjs';

const { Option } = Select;

const PurchaseManagement: React.FC = () => {
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [detailModal, setDetailModal] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [form] = Form.useForm();

  const passedRequirements = (location.state as any)?.requirements as MaterialRequirement[];
  const passedPlanId = (location.state as any)?.planId;

  useEffect(() => {
    loadOrders();
    loadSuppliers();
    loadMaterials();

    if (passedRequirements && passedRequirements.length > 0) {
      const supplierGroups = new Map<string, MaterialRequirement[]>();
      passedRequirements.forEach(req => {
        if (!supplierGroups.has(req.supplierId)) {
          supplierGroups.set(req.supplierId, []);
        }
        supplierGroups.get(req.supplierId)!.push(req);
      });

      const items = passedRequirements.map(req => ({
        materialId: req.materialId,
        quantity: req.requiredQuantity,
        unitPrice: req.unitPrice
      }));

      form.setFieldsValue({
        supplierId: passedRequirements[0].supplierId,
        items
      });
      setCreateModal(true);
    }
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const response = await api.production.getPurchaseOrders();
      setOrders(response.data);
    } catch (error) {
      message.error('加载采购订单失败');
    } finally {
      setLoading(false);
    }
  };

  const loadSuppliers = async () => {
    try {
      const response = await api.base.getSuppliers('active');
      setSuppliers(response.data);
    } catch (error) {
      message.error('加载供应商列表失败');
    }
  };

  const loadMaterials = async () => {
    try {
      const response = await api.base.getMaterials('active');
      setMaterials(response.data);
    } catch (error) {
      message.error('加载原材料列表失败');
    }
  };

  const handleViewDetail = async (order: PurchaseOrder) => {
    try {
      setSelectedOrder(order);
      setDetailModal(true);
    } catch (error) {
      message.error('加载订单详情失败');
    }
  };

  const handleConfirmOrder = async (orderId: string) => {
    try {
      await api.production.confirmPurchaseOrder(orderId);
      message.success('采购订单已确认，已发送给供应商');
      loadOrders();
    } catch (error) {
      message.error('确认订单失败');
    }
  };

  const handleCreateOrder = async (values: any) => {
    try {
      await api.production.createPurchaseOrder(values);
      message.success('采购订单创建成功');
      setCreateModal(false);
      form.resetFields();
      loadOrders();
    } catch (error) {
      message.error('创建采购订单失败');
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
      title: '原材料种类',
      dataIndex: 'items',
      key: 'itemCount',
      render: (items: any[]) => items.length
    },
    {
      title: '总金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (value: number) => <strong>¥{value.toFixed(2)}</strong>
    },
    {
      title: '质检状态',
      key: 'qualityStatus',
      render: (_: any, record: PurchaseOrder) => {
        const pending = record.items.filter(i => i.qualityStatus === 'pending' || !i.qualityStatus).length;
        const qualified = record.items.filter(i => i.qualityStatus === 'qualified').length;
        const unqualified = record.items.filter(i => i.qualityStatus === 'unqualified').length;
        
        return (
          <Space size="small">
            {pending > 0 && <Tag color="orange">待质检 {pending}</Tag>}
            {qualified > 0 && <Tag color="green">合格 {qualified}</Tag>}
            {unqualified > 0 && <Tag color="red">不合格 {unqualified}</Tag>}
          </Space>
        );
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          draft: { color: 'default', text: '草稿' },
          sent: { color: 'blue', text: '已发送' },
          confirmed: { color: 'processing', text: '供应商已确认' },
          partial_arrived: { color: 'orange', text: '部分到货' },
          arrived: { color: 'success', text: '全部到货' },
          completed: { color: 'green', text: '已完成' },
          cancelled: { color: 'red', text: '已取消' }
        };
        const s = statusMap[status] || statusMap.draft;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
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
      width: 200,
      render: (_: any, record: PurchaseOrder) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {record.status === 'sent' && (
            <Button type="link" size="small" icon={<CheckOutlined />} onClick={() => handleConfirmOrder(record._id)}>
              供应商确认
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>采购管理</h2>
        <Space>
          <Button type="primary" icon={<FileTextOutlined />} onClick={() => setCreateModal(true)}>
            新建采购订单
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadOrders} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Card>
        {orders.length > 0 ? (
          <Table
            columns={columns}
            dataSource={orders}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无采购订单" />
        )}
      </Card>

      <Modal
        title="采购订单详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={null}
        width={800}
      >
        {selectedOrder && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="采购单号">{selectedOrder.orderNo}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{selectedOrder.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="供应商">
                {(selectedOrder.supplierId as any)?.name}
              </Descriptions.Item>
              <Descriptions.Item label="联系人">
                {(selectedOrder.supplierId as any)?.contact}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">
                {(selectedOrder.supplierId as any)?.phone}
              </Descriptions.Item>
              <Descriptions.Item label="总金额">
                <strong style={{ color: '#f5222d' }}>¥{selectedOrder.totalAmount.toFixed(2)}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(selectedOrder.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            </Descriptions>

            <h4 style={{ marginBottom: '12px' }}>采购明细</h4>
            <Table
              size="small"
              columns={[
                { title: '原材料名称', dataIndex: ['materialId', 'name'], key: 'name' },
                { title: '品牌规格', key: 'spec', render: (_: any, r: any) => `${r.materialId.brand} ${r.materialId.specification}` },
                { title: '单位', dataIndex: ['materialId', 'unit'], key: 'unit' },
                { title: '数量', dataIndex: 'quantity', key: 'quantity' },
                { title: '单价', dataIndex: 'unitPrice', key: 'unitPrice', render: (v: number) => `¥${v.toFixed(2)}` },
                { title: '小计', key: 'subtotal', render: (_: any, r: any) => `¥${(r.quantity * r.unitPrice).toFixed(2)}` },
                {
                  title: '质检状态',
                  dataIndex: 'qualityStatus',
                  key: 'qualityStatus',
                  render: (status: string) => {
                    if (!status) return <Tag color="orange">待质检</Tag>;
                    return status === 'qualified' ? 
                      <span className="quality-badge qualified">合格</span> :
                      <span className="quality-badge unqualified">不合格</span>;
                  }
                },
                { title: '批次号', dataIndex: 'batchNo', key: 'batchNo' }
              ]}
              dataSource={selectedOrder.items}
              rowKey="materialId"
              pagination={false}
            />
          </div>
        )}
      </Modal>

      <Modal
        title="创建采购订单"
        open={createModal}
        onCancel={() => setCreateModal(false)}
        width={700}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateOrder}>
          <Form.Item
            name="supplierId"
            label="供应商"
            rules={[{ required: true, message: '请选择供应商' }]}
          >
            <Select placeholder="请选择供应商">
              {suppliers.map(s => (
                <Option key={s._id} value={s._id}>{s.name} - {s.contact}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="采购明细">
            <Form.List name="items">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                      <Form.Item
                        {...restField}
                        name={[name, 'materialId']}
                        rules={[{ required: true, message: '请选择原材料' }]}
                      >
                        <Select placeholder="原材料" style={{ width: 180 }}>
                          {materials.map(m => (
                            <Option key={m._id} value={m._id}>{m.name}</Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'quantity']}
                        rules={[{ required: true, message: '请输入数量' }]}
                      >
                        <InputNumber placeholder="数量" min={1} style={{ width: 100 }} />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'unitPrice']}
                        rules={[{ required: true, message: '请输入单价' }]}
                      >
                        <InputNumber placeholder="单价" min={0} step={0.01} style={{ width: 100 }} />
                      </Form.Item>
                      <Button type="text" danger onClick={() => remove(name)}>删除</Button>
                    </Space>
                  ))}
                  <Button type="dashed" onClick={() => add()} block icon={<FileTextOutlined />}>
                    添加原材料
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>

          <Alert
            message="采购流程说明"
            description="采购订单创建后发送给供应商确认。供应商确认后，系统跟踪原材料到货并自动生成质检任务。"
            type="info"
            showIcon
            style={{ marginBottom: '16px' }}
          />

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setCreateModal(false)}>取消</Button>
              <Button type="primary" htmlType="submit" icon={<SendOutlined />}>
                创建并发送
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default PurchaseManagement;
