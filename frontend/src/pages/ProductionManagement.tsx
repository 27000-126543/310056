import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Form, DatePicker, message, Progress, Card, Row, Col, Descriptions, Empty, List, InputNumber, Alert } from 'antd';
import { PlusOutlined, EyeOutlined, PlayCircleOutlined, CheckCircleOutlined, ReloadOutlined, OrderedListOutlined, ShoppingOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { ProductionPlan, MaterialRequirement, ProductionRecord } from '../types';
import dayjs from 'dayjs';

const ProductionManagement: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<ProductionPlan[]>([]);
  const [records, setRecords] = useState<ProductionRecord[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ProductionPlan | null>(null);
  const [materialModal, setMaterialModal] = useState(false);
  const [materialRequirements, setMaterialRequirements] = useState<MaterialRequirement[]>([]);
  const [pickModal, setPickModal] = useState(false);
  const [finishModal, setFinishModal] = useState(false);
  const [pickingPlan, setPickingPlan] = useState<ProductionPlan | null>(null);
  const [pickingItem, setPickingItem] = useState<any>(null);
  const [form] = Form.useForm();
  const [finishForm] = Form.useForm();

  useEffect(() => {
    loadPlans();
    loadRecords();
  }, []);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const response = await api.production.getPlans();
      setPlans(response.data);
    } catch (error) {
      message.error('加载生产计划失败');
    } finally {
      setLoading(false);
    }
  };

  const loadRecords = async () => {
    try {
      const response = await api.production.getProductionRecords();
      setRecords(response.data);
    } catch (error) {
      message.error('加载生产记录失败');
    }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    try {
      await api.production.generatePlan();
      message.success('生产计划生成成功');
      loadPlans();
    } catch (error) {
      message.error('生成生产计划失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewMaterials = async (plan: ProductionPlan) => {
    try {
      const response = await api.production.getMaterialRequirements(plan._id);
      setMaterialRequirements(response.data);
      setSelectedPlan(plan);
      setMaterialModal(true);
    } catch (error) {
      message.error('加载原材料需求失败');
    }
  };

  const handleCreatePurchase = () => {
    setMaterialModal(false);
    navigate('/purchase', { state: { requirements: materialRequirements, planId: selectedPlan?._id } });
  };

  const handleStartProduction = (plan: ProductionPlan, item: any) => {
    setPickingPlan(plan);
    setPickingItem(item);
    form.setFieldsValue({
      planId: plan._id,
      dishId: item.dishId._id,
      quantity: item.plannedQuantity
    });
    setPickModal(true);
  };

  const handlePickMaterials = async (values: any) => {
    try {
      const materialBatches = (values.materials || []).filter((m: any) => m.quantity > 0).map((m: any) => ({
        materialId: m.materialId,
        batchNo: m.batchNo,
        quantity: m.quantity
      }));

      await api.production.pickMaterials({
        planId: pickingPlan?._id,
        dishId: pickingItem?.dishId?._id || pickingItem?.dishId,
        materialBatches,
        quantity: values.quantity
      });

      message.success('领料成功，开始生产');
      setPickModal(false);
      loadPlans();
      loadRecords();
    } catch (error: any) {
      message.error(error.response?.data?.message || '领料失败');
    }
  };

  const handleFinishProduction = (record: ProductionRecord) => {
    finishForm.setFieldsValue({
      recordId: record._id,
      actualQuantity: record.produceQuantity,
      expiryDate: dayjs().add(2, 'day')
    });
    setFinishModal(true);
  };

  const handleFinishSubmit = async (values: any) => {
    try {
      await api.production.finishProduction({
        recordId: values.recordId,
        actualQuantity: values.actualQuantity,
        expiryDate: values.expiryDate.format('YYYY-MM-DD')
      });

      message.success('生产完成');
      setFinishModal(false);
      loadPlans();
      loadRecords();
    } catch (error) {
      message.error('生产完成处理失败');
    }
  };

  const columns = [
    {
      title: '计划号',
      dataIndex: 'planNo',
      key: 'planNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '计划日期',
      dataIndex: 'planDate',
      key: 'planDate',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD')
    },
    {
      title: '菜品数',
      dataIndex: 'items',
      key: 'dishCount',
      render: (items: any[]) => items.length
    },
    {
      title: '生产进度',
      key: 'progress',
      render: (_: any, record: ProductionPlan) => {
        const completed = record.items.filter(i => i.status === 'completed').length;
        const total = record.items.length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        return <Progress percent={percent} size="small" />;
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
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      render: (_: any, record: ProductionPlan) => (
        <Space size="small">
          <Button type="link" size="small" icon={<OrderedListOutlined />} onClick={() => handleViewMaterials(record)}>
            原材料需求
          </Button>
        </Space>
      )
    }
  ];

  const getItemColumns = (record: ProductionPlan) => [
    {
      title: '菜品名称',
      dataIndex: ['dishId', 'name'],
      key: 'name',
      render: (name: string, item: any) => name || (item.dishId as any)?.name
    },
    {
      title: '计划数量',
      dataIndex: 'plannedQuantity',
      key: 'plannedQuantity'
    },
    {
      title: '实际数量',
      dataIndex: 'actualQuantity',
      key: 'actualQuantity',
      render: (v: number) => v || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          pending: { color: 'default', text: '待生产' },
          producing: { color: 'processing', text: '生产中' },
          completed: { color: 'success', text: '已完成' }
        };
        const s = statusMap[status] || statusMap.pending;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_: any, item: any) => (
        <Space size="small">
          {item.status === 'pending' && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStartProduction(record, item)}>
              开始生产
            </Button>
          )}
        </Space>
      )
    }
  ];

  const recordColumns = [
    {
      title: '生产批次',
      dataIndex: 'batchNo',
      key: 'batchNo',
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '菜品',
      dataIndex: ['dishId', 'name'],
      key: 'dishName'
    },
    {
      title: '数量',
      dataIndex: 'produceQuantity',
      key: 'quantity'
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      key: 'startTime',
      render: (d: string) => dayjs(d).format('MM-DD HH:mm')
    },
    {
      title: '结束时间',
      dataIndex: 'endTime',
      key: 'endTime',
      render: (d: string) => d ? dayjs(d).format('MM-DD HH:mm') : '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          picking: { color: 'orange', text: '领料中' },
          producing: { color: 'processing', text: '生产中' },
          completed: { color: 'success', text: '已完成' }
        };
        const s = statusMap[status] || statusMap.picking;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ProductionRecord) => (
        record.status === 'producing' && (
          <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => handleFinishProduction(record)}>
            生产完成
          </Button>
        )
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>生产管理</h2>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleGeneratePlan} loading={loading}>
            生成生产计划
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadPlans} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Card title="生产计划" style={{ marginBottom: '16px' }}>
        {plans.length > 0 ? (
          <Table
            columns={columns}
            dataSource={plans}
            rowKey="_id"
            loading={loading}
            expandable={{
              expandedRowRender: (record) => (
                <Table
                  columns={getItemColumns(record)}
                  dataSource={record.items}
                  rowKey="dishId"
                  pagination={false}
                  size="small"
                />
              )
            }}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无生产计划，点击上方按钮生成" />
        )}
      </Card>

      <Card title="生产记录">
        {records.length > 0 ? (
          <Table
            columns={recordColumns}
            dataSource={records}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无生产记录" />
        )}
      </Card>

      <Modal
        title="原材料需求计算"
        open={materialModal}
        onCancel={() => setMaterialModal(false)}
        width={800}
        footer={[
          <Button key="close" onClick={() => setMaterialModal(false)}>关闭</Button>,
          <Button key="purchase" type="primary" icon={<ShoppingOutlined />} onClick={handleCreatePurchase}>
            生成采购订单
          </Button>
        ]}
      >
        {selectedPlan && (
          <Descriptions size="small" bordered style={{ marginBottom: '16px' }}>
            <Descriptions.Item label="计划号">{selectedPlan.planNo}</Descriptions.Item>
            <Descriptions.Item label="计划日期">{dayjs(selectedPlan.planDate).format('YYYY-MM-DD')}</Descriptions.Item>
          </Descriptions>
        )}

        <h4 style={{ marginBottom: '12px' }}>原材料需求清单</h4>
        <Table
          size="small"
          columns={[
            { title: '原材料名称', dataIndex: 'materialName', key: 'materialName' },
            { title: '品牌', dataIndex: 'brand', key: 'brand' },
            { title: '规格', dataIndex: 'specification', key: 'specification' },
            { title: '单位', dataIndex: 'unit', key: 'unit' },
            { title: '需求数量', dataIndex: 'requiredQuantity', key: 'requiredQuantity' },
            { title: '单价', dataIndex: 'unitPrice', key: 'unitPrice', render: (v: number) => `¥${v.toFixed(2)}` },
            { title: '供应商', dataIndex: 'supplierName', key: 'supplierName' },
            { title: '小计', key: 'subtotal', render: (_: any, r: MaterialRequirement) => `¥${(r.requiredQuantity * r.unitPrice).toFixed(2)}` }
          ]}
          dataSource={materialRequirements}
          rowKey="materialId"
          pagination={false}
          summary={(pageData) => {
            const total = pageData.reduce((sum, r) => sum + r.requiredQuantity * r.unitPrice, 0);
            return (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={6}>
                  <strong>总计</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1}>
                  <strong style={{ color: '#f5222d' }}>¥{total.toFixed(2)}</strong>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            );
          }}
        />
      </Modal>

      <Modal
        title="扫码领料"
        open={pickModal}
        onCancel={() => setPickModal(false)}
        width={600}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handlePickMaterials}>
          <Form.Item name="planId" hidden><InputNumber /></Form.Item>
          <Form.Item name="dishId" hidden><InputNumber /></Form.Item>

          <Descriptions size="small" bordered style={{ marginBottom: '16px' }}>
            <Descriptions.Item label="菜品">{pickingItem?.dishId?.name}</Descriptions.Item>
            <Descriptions.Item label="计划数量">{pickingItem?.plannedQuantity}</Descriptions.Item>
          </Descriptions>

          <Form.Item
            name="quantity"
            label="生产数量"
            rules={[{ required: true, message: '请输入生产数量' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name={['materials', 0, 'materialId']}
            label="原材料批次"
            extra="请扫描原材料批次二维码或手动输入"
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>

          <Alert
            message="领料说明"
            description="生产人员扫码领料后系统自动记录批次信息，完工后扫码入库。"
            type="info"
            showIcon
            style={{ marginBottom: '16px' }}
          />

          <Form.Item shouldUpdate noStyle>
            {({ getFieldValue }) => {
              const materials = getFieldValue('materials');
              return (
                <List
                  size="small"
                  header={<strong>原材料清单</strong>}
                  dataSource={pickingItem?.dishId?.recipe || []}
                  renderItem={(recipe: any, index: number) => (
                    <List.Item
                      actions={[
                        <span style={{ color: '#999' }}>需要: {recipe.quantity * (getFieldValue('quantity') || 0)} {pickingItem?.dishId?.unit}</span>
                      ]}
                    >
                      <Space>
                        <Form.Item
                          name={['materials', index, 'materialId']}
                          initialValue={recipe.materialId}
                          noStyle
                        >
                          <InputNumber style={{ width: '100%' }} />
                        </Form.Item>
                        <span>批次号:</span>
                        <Form.Item
                          name={['materials', index, 'batchNo']}
                          noStyle
                        >
                          <InputNumber style={{ width: 200 }} />
                        </Form.Item>
                        <span>数量:</span>
                        <Form.Item
                          name={['materials', index, 'quantity']}
                          noStyle
                        >
                          <InputNumber min={0} style={{ width: 100 }} />
                        </Form.Item>
                      </Space>
                    </List.Item>
                  )}
                />
              );
            }}
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: '16px' }}>
            <Space>
              <Button onClick={() => setPickModal(false)}>取消</Button>
              <Button type="primary" htmlType="submit">确认领料</Button>
            </Space>
          </div>
        </Form>
      </Modal>

      <Modal
        title="生产完成入库"
        open={finishModal}
        onCancel={() => setFinishModal(false)}
        width={500}
        footer={null}
      >
        <Form form={finishForm} layout="vertical" onFinish={handleFinishSubmit}>
          <Form.Item name="recordId" hidden><InputNumber /></Form.Item>

          <Form.Item
            name="actualQuantity"
            label="实际产出数量"
            rules={[{ required: true, message: '请输入实际产出数量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="expiryDate"
            label="保质期至"
            rules={[{ required: true, message: '请选择保质期' }]}
          >
            <DatePicker style={{ width: '100%' }} showTime disabledDate={(d) => d && d < dayjs().startOf('day')} />
          </Form.Item>

          <Alert
            message="入库说明"
            description="完工后扫码入库，系统自动更新半成品和成品库存，并记录生产批次。"
            type="success"
            showIcon
            style={{ marginBottom: '16px' }}
          />

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setFinishModal(false)}>取消</Button>
              <Button type="primary" htmlType="submit">确认入库</Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default ProductionManagement;
