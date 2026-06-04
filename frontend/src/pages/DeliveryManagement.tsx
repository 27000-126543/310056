import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Select, message, Card, Empty, List, Progress, Row, Col, Descriptions, Input, Alert } from 'antd';
import { PlusOutlined, EyeOutlined, ReloadOutlined, PlayCircleOutlined, CarOutlined, CheckCircleOutlined, EnvironmentOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { DeliveryRoute, DeliveryTask } from '../types';
import dayjs from 'dayjs';

const { Option } = Select;

const DeliveryManagement: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [routes, setRoutes] = useState<DeliveryRoute[]>([]);
  const [tasks, setTasks] = useState<DeliveryTask[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [detailModal, setDetailModal] = useState(false);
  const [assignModal, setAssignModal] = useState(false);
  const [loadModal, setLoadModal] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<DeliveryRoute | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [form] = Form.useForm();
  const [trafficCondition, setTrafficCondition] = useState('normal');

  useEffect(() => {
    loadRoutes();
    loadTasks();
    loadDrivers();
  }, []);

  const loadRoutes = async () => {
    setLoading(true);
    try {
      const response = await api.delivery.getRoutes();
      setRoutes(response.data);
    } catch (error) {
      message.error('加载配送路线失败');
    } finally {
      setLoading(false);
    }
  };

  const loadTasks = async () => {
    try {
      const response = await api.delivery.getTasks();
      setTasks(response.data);
    } catch (error) {
      message.error('加载配送任务失败');
    }
  };

  const loadDrivers = async () => {
    try {
      const response = await api.delivery.getDrivers();
      setDrivers(response.data);
    } catch (error) {
      message.error('加载司机列表失败');
    }
  };

  const handleGenerateRoutes = async () => {
    setLoading(true);
    try {
      await api.delivery.generateRoutes({
        deliveryDate: dayjs().format('YYYY-MM-DD'),
        trafficCondition
      });
      message.success('配送路线生成成功');
      loadRoutes();
      loadTasks();
    } catch (error) {
      message.error('生成配送路线失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewRoute = async (route: DeliveryRoute) => {
    try {
      const response = await api.delivery.getRoute(route._id);
      setSelectedRoute(response.data);
      setDetailModal(true);
    } catch (error) {
      message.error('加载路线详情失败');
    }
  };

  const handleAssignDriver = (route: DeliveryRoute) => {
    setSelectedRoute(route);
    form.setFieldsValue({
      driverId: route.driverId?._id || undefined,
      vehicleNo: route.vehicleNo || ''
    });
    setAssignModal(true);
  };

  const handleAssignSubmit = async (values: any) => {
    if (!selectedRoute) return;
    
    try {
      await api.delivery.assignDriver(selectedRoute._id, values.driverId, values.vehicleNo);
      message.success('司机分配成功');
      setAssignModal(false);
      loadRoutes();
      loadTasks();
    } catch (error) {
      message.error('分配司机失败');
    }
  };

  const handleLoading = (route: DeliveryRoute) => {
    setSelectedRoute(route);
    const pendingTasks = tasks.filter(t => t.routeId?._id === route._id && t.status === 'pending');
    setSelectedTasks(pendingTasks.map(t => t._id));
    setLoadModal(true);
  };

  const handleConfirmLoading = async () => {
    if (!selectedRoute) return;
    
    try {
      await api.delivery.confirmLoading(selectedRoute._id, selectedTasks);
      message.success('装车确认成功，已出发');
      setLoadModal(false);
      loadRoutes();
      loadTasks();
    } catch (error) {
      message.error('装车确认失败');
    }
  };

  const columns = [
    {
      title: '路线编号',
      dataIndex: 'routeNo',
      key: 'routeNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '配送门店数',
      key: 'storeCount',
      render: (_: any, record: DeliveryRoute) => record.stores.length
    },
    {
      title: '总里程',
      dataIndex: 'totalDistance',
      key: 'totalDistance',
      render: (value: number) => `${value} km`
    },
    {
      title: '预计时长',
      dataIndex: 'totalEstimatedTime',
      key: 'totalEstimatedTime',
      render: (value: number) => `${Math.floor(value / 60)}小时${value % 60}分钟`
    },
    {
      title: '司机',
      key: 'driver',
      render: (_: any, record: DeliveryRoute) => record.driverId?.name || '未分配'
    },
    {
      title: '车辆',
      dataIndex: 'vehicleNo',
      key: 'vehicleNo',
      render: (text: string) => text || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          planned: { color: 'default', text: '已规划' },
          loading: { color: 'blue', text: '装车中' },
          in_transit: { color: 'processing', text: '配送中' },
          completed: { color: 'success', text: '已完成' }
        };
        const s = statusMap[status] || statusMap.planned;
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      render: (_: any, record: DeliveryRoute) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewRoute(record)}>
            详情
          </Button>
          {record.status === 'planned' && (
            <Button type="link" size="small" onClick={() => handleAssignDriver(record)}>
              分配司机
            </Button>
          )}
          {record.status === 'loading' && (
            <Button type="link" size="small" icon={<CarOutlined />} onClick={() => handleLoading(record)}>
              装车出发
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>配送调度</h2>
        <Space>
          <Select
            value={trafficCondition}
            onChange={setTrafficCondition}
            style={{ width: 150 }}
          >
            <Option value="light">畅通</Option>
            <Option value="normal">正常</Option>
            <Option value="heavy">拥堵</Option>
            <Option value="congested">严重拥堵</Option>
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleGenerateRoutes} loading={loading}>
            智能规划路线
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadRoutes} loading={loading}>
            刷新
          </Button>
          <Button onClick={() => navigate('/delivery/tasks')}>配送任务</Button>
        </Space>
      </div>

      <Card
        title="智能路线规划说明"
        style={{ marginBottom: '16px' }}
        type="inner"
      >
        <p><EnvironmentOutlined /> 系统根据各门店位置、交通状况和时效要求自动规划最优配送路线。</p>
        <p><ClockCircleOutlined /> 考虑因素：门店距离、交通拥堵情况、配送时效要求、车辆装载量。</p>
      </Card>

      <Card title="配送路线">
        {routes.length > 0 ? (
          <Table
            columns={columns}
            dataSource={routes}
            rowKey="_id"
            loading={loading}
            expandable={{
              expandedRowRender: (record) => (
                <div>
                  <h4 style={{ marginBottom: '12px' }}>配送顺序</h4>
                  <List
                    size="small"
                    dataSource={[
                      { name: '中央厨房', address: '北京市朝阳区中央厨房', isKitchen: true },
                      ...record.stores.sort((a, b) => a.sequence - b.sequence).map(s => ({
                        name: (s.storeId as any).name,
                        address: (s.storeId as any).address,
                        distance: s.distance,
                        estimatedTime: s.estimatedTime,
                        orderCount: s.orderIds.length
                      }))
                    ]}
                    renderItem={(item: any, index) => (
                      <List.Item className={item.isKitchen ? 'store-route-item kitchen' : 'store-route-item'}>
                        <Space>
                          <Tag color={item.isKitchen ? 'green' : 'blue'}>{index}</Tag>
                          <div>
                            <div style={{ fontWeight: 500 }}>{item.name}</div>
                            <div style={{ color: '#999', fontSize: '12px' }}>{item.address}</div>
                            {!item.isKitchen && (
                              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                                <Space>
                                  <Tag>里程: {item.distance}km</Tag>
                                  <Tag>预计: {item.estimatedTime}分钟</Tag>
                                  <Tag>订单: {item.orderCount}个</Tag>
                                </Space>
                              </div>
                            )}
                          </div>
                        </Space>
                      </List.Item>
                    )}
                  />
                </div>
              )
            }}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无配送路线，点击上方按钮智能规划" />
        )}
      </Card>

      <Modal
        title="配送路线详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        width={800}
        footer={null}
      >
        {selectedRoute && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="路线编号">{selectedRoute.routeNo}</Descriptions.Item>
              <Descriptions.Item label="总里程">{selectedRoute.totalDistance} km</Descriptions.Item>
              <Descriptions.Item label="预计时长">{Math.floor(selectedRoute.totalEstimatedTime / 60)}小时{selectedRoute.totalEstimatedTime % 60}分钟</Descriptions.Item>
              <Descriptions.Item label="司机">{selectedRoute.driverId?.name || '-'}</Descriptions.Item>
              <Descriptions.Item label="车辆">{selectedRoute.vehicleNo || '-'}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{selectedRoute.status}</Tag>
              </Descriptions.Item>
              {selectedRoute.departureTime && (
                <Descriptions.Item label="出发时间">{dayjs(selectedRoute.departureTime).format('MM-DD HH:mm')}</Descriptions.Item>
              )}
              {selectedRoute.arrivalTime && (
                <Descriptions.Item label="到达时间">{dayjs(selectedRoute.arrivalTime).format('MM-DD HH:mm')}</Descriptions.Item>
              )}
            </Descriptions>

            <div className="route-map-container">
              <div style={{ textAlign: 'center', color: '#999' }}>
                <EnvironmentOutlined style={{ fontSize: '48px', color: '#1677ff', marginBottom: '12px' }} />
                <p>配送路线可视化地图</p>
                <p style={{ fontSize: '12px' }}>
                  中央厨房 → {selectedRoute.stores.sort((a, b) => a.sequence - b.sequence).map(s => (s.storeId as any).name).join(' → ')}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title="分配司机和车辆"
        open={assignModal}
        onCancel={() => setAssignModal(false)}
        width={500}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleAssignSubmit}>
          <Form.Item
            name="driverId"
            label="司机"
            rules={[{ required: true, message: '请选择司机' }]}
          >
            <Select placeholder="请选择司机">
              {drivers.map(d => (
                <Option key={d._id} value={d._id}>{d.name} - {d.phone}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="vehicleNo"
            label="车牌号"
            rules={[{ required: true, message: '请输入车牌号' }]}
          >
            <Input placeholder="请输入车牌号" />
          </Form.Item>

          <Alert
            message="配送说明"
            description="分配司机后，系统自动为每个订单生成配送任务。司机扫码装车后出发，门店收货时扫码确认。"
            type="info"
            showIcon
            style={{ marginBottom: '16px' }}
          />

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setAssignModal(false)}>取消</Button>
              <Button type="primary" htmlType="submit">确认分配</Button>
            </Space>
          </div>
        </Form>
      </Modal>

      <Modal
        title="扫码装车确认"
        open={loadModal}
        onCancel={() => setLoadModal(false)}
        width={600}
        footer={null}
      >
        <div style={{ marginBottom: '16px' }}>
          <Card size="small" style={{ background: '#f5f5f5' }}>
            <div className="detail-row">
              <span className="label">路线:</span>
              <span className="value">{selectedRoute?.routeNo}</span>
            </div>
            <div className="detail-row">
              <span className="label">司机:</span>
              <span className="value">{selectedRoute?.driverId?.name}</span>
            </div>
            <div className="detail-row">
              <span className="label">车辆:</span>
              <span className="value">{selectedRoute?.vehicleNo}</span>
            </div>
          </Card>
        </div>

        <h4 style={{ marginBottom: '12px' }}>待装车任务</h4>
        <List
          size="small"
          bordered
          dataSource={tasks.filter(t => t.routeId?._id === selectedRoute?._id)}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Tag color="blue">{item.status === 'pending' ? '待装车' : item.status}</Tag>
              ]}
            >
              <Space>
                <Input
                  type="checkbox"
                  checked={selectedTasks.includes(item._id)}
                  onChange={(e: any) => {
                    if (e.target.checked) {
                      setSelectedTasks([...selectedTasks, item._id]);
                    } else {
                      setSelectedTasks(selectedTasks.filter(id => id !== item._id));
                    }
                  }}
                />
                <div>
                  <div style={{ fontWeight: 500 }}>
                    {(item.storeId as any).name} - {item.taskNo}
                  </div>
                  <div style={{ fontSize: '12px', color: '#999' }}>
                    {item.items.length}种菜品，共{item.items.reduce((sum, i) => sum + i.quantity, 0)}份
                  </div>
                </div>
              </Space>
            </List.Item>
          )}
        />

        <Alert
          message="装车说明"
          description="司机扫码装车后出发，系统自动更新库存状态。门店收货时扫码确认，系统自动更新门店库存并触发财务结算。"
          type="success"
          showIcon
          style={{ marginTop: '16px', marginBottom: '16px' }}
        />

        <div style={{ textAlign: 'right' }}>
          <Space>
            <Button onClick={() => setLoadModal(false)}>取消</Button>
            <Button 
              type="primary" 
              icon={<PlayCircleOutlined />}
              onClick={handleConfirmLoading}
              disabled={selectedTasks.length === 0}
            >
              确认装车并出发
            </Button>
          </Space>
        </div>
      </Modal>
    </div>
  );
};

export default DeliveryManagement;
