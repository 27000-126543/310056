import React, { useState, useEffect } from 'react';
import { Card, Form, Select, Input, Button, Space, Table, message, Upload, Row, Col, Alert, Descriptions, Tag, InputNumber } from 'antd';
import { PlusOutlined, CameraOutlined, ReloadOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store';
import { StoreOrder, DeliveryTask } from '../types';
import dayjs from 'dayjs';

const { TextArea } = Input;
const { Option } = Select;

interface ReturnItem {
  dishId: string;
  dishName: string;
  batchNo: string;
  quantity: number;
  maxQuantity: number;
  reason: string;
  photos: File[];
}

const CreateReturn: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [deliveredTasks, setDeliveredTasks] = useState<DeliveryTask[]>([]);

  useEffect(() => {
    loadDeliveredOrders();
  }, [user]);

  const loadDeliveredOrders = async () => {
    try {
      const [ordersRes, tasksRes] = await Promise.all([
        api.orders.getOrders({ status: 'delivered' }),
        api.delivery.getTasks({ status: 'delivered' })
      ]);
      
      setOrders(ordersRes.data);
      setDeliveredTasks(tasksRes.data);
    } catch (error) {
      message.error('加载已送达订单失败');
    }
  };

  const handleOrderSelect = (orderId: string) => {
    const order = orders.find(o => o._id === orderId);
    setSelectedOrder(order || null);
    
    if (order) {
      const task = deliveredTasks.find(t => t.storeOrderId?._id === orderId);
      const items: ReturnItem[] = order.items.map(item => ({
        dishId: item.dishId._id,
        dishName: (item.dishId as any).name,
        batchNo: task?.items.find(i => i.dishId._id === item.dishId._id)?.batchNo || '',
        quantity: 0,
        maxQuantity: item.quantity,
        reason: '',
        photos: []
      }));
      setReturnItems(items);
    } else {
      setReturnItems([]);
    }
  };

  const handleQuantityChange = (index: number, value: number) => {
    const newItems = [...returnItems];
    newItems[index].quantity = value || 0;
    setReturnItems(newItems);
  };

  const handleReasonChange = (index: number, value: string) => {
    const newItems = [...returnItems];
    newItems[index].reason = value;
    setReturnItems(newItems);
  };

  const handlePhotosChange = (index: number, fileList: any[]) => {
    const newItems = [...returnItems];
    newItems[index].photos = fileList.map(f => f.originFileObj || f);
    setReturnItems(newItems);
  };

  const totalQuantity = returnItems.reduce((sum, item) => sum + item.quantity, 0);
  const validItems = returnItems.filter(item => item.quantity > 0);

  const handleSubmit = async () => {
    if (!selectedOrder) {
      message.error('请选择订单');
      return;
    }

    if (validItems.length === 0) {
      message.error('请至少选择一个退货商品');
      return;
    }

    const itemsWithReason = validItems.filter(item => item.reason.trim());
    if (itemsWithReason.length < validItems.length) {
      message.error('请填写所有退货商品的退货原因');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('storeOrderId', selectedOrder._id);
      if (user?.storeId) {
        formData.append('storeId', user.storeId);
      }

      validItems.forEach((item, index) => {
        formData.append(`items[${index}][dishId]`, item.dishId);
        formData.append(`items[${index}][batchNo]`, item.batchNo);
        formData.append(`items[${index}][quantity]`, item.quantity.toString());
        formData.append(`items[${index}][reason]`, item.reason);

        item.photos.forEach((photo, photoIndex) => {
          formData.append(`photos`, photo, `item_${index}_photo_${photoIndex}`);
        });
      });

      await api.delivery.createReturn(formData);
      message.success('退货申请提交成功，系统将自动判定');
      navigate('/returns');
    } catch (error: any) {
      message.error(error.response?.data?.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '菜品名称',
      dataIndex: 'dishName',
      key: 'dishName',
      width: 150
    },
    {
      title: '批次号',
      dataIndex: 'batchNo',
      key: 'batchNo',
      width: 180,
      render: (text: string) => text || '-'
    },
    {
      title: '已送达数量',
      dataIndex: 'maxQuantity',
      key: 'maxQuantity',
      width: 120,
      render: (value: number, record: ReturnItem) => `${value} 份`
    },
    {
      title: '退货数量',
      key: 'quantity',
      width: 180,
      render: (_: any, record: ReturnItem, index: number) => (
        <InputNumber
          min={0}
          max={record.maxQuantity}
          value={record.quantity}
          onChange={(value) => handleQuantityChange(index, value as number)}
          style={{ width: '100%' }}
        />
      )
    },
    {
      title: '退货原因',
      key: 'reason',
      width: 250,
      render: (_: any, record: ReturnItem, index: number) => (
        <Select
          value={record.reason || undefined}
          onChange={(value) => handleReasonChange(index, value)}
          placeholder="请选择原因"
          style={{ width: '100%' }}
        >
          <Option value="商品变质，有异味">商品变质，有异味</Option>
          <Option value="包装破损，有渗漏">包装破损，有渗漏</Option>
          <Option value="商品已过期或临期">商品已过期或临期</Option>
          <Option value="配送商品与订单不符">配送商品与订单不符</Option>
          <Option value="商品数量不足">商品数量不足</Option>
          <Option value="质量问题，口感异常">质量问题，口感异常</Option>
          <Option value="其他原因">其他原因</Option>
        </Select>
      )
    },
    {
      title: '照片凭证',
      key: 'photos',
      width: 200,
      render: (_: any, record: ReturnItem, index: number) => (
        <Upload
          multiple
          listType="picture-card"
          maxCount={3}
          fileList={record.photos.map((f, i) => ({
            uid: `-${i}`,
            name: `photo_${i}.jpg`,
            status: 'done',
            originFileObj: f as any
          }))}
          onChange={({ fileList }) => handlePhotosChange(index, fileList)}
          beforeUpload={() => false}
          accept="image/*"
        >
          <div>
            <CameraOutlined />
            <div style={{ marginTop: 8 }}>上传</div>
          </div>
        </Upload>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>申请退货</h2>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/returns')}>
          返回列表
        </Button>
      </div>

      <Form layout="vertical" onFinish={handleSubmit}>
        <Card style={{ marginBottom: '16px' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Form.Item
                name="storeOrderId"
                label="选择订单"
                rules={[{ required: true, message: '请选择要退货的订单' }]}
              >
                <Select
                  placeholder="请选择已送达的订单"
                  onChange={handleOrderSelect}
                  showSearch
                  optionFilterProp="children"
                >
                  {orders.map(order => (
                    <Option key={order._id} value={order._id}>
                      {order.orderNo} - {dayjs(order.deliveryDate).format('MM-DD')} - ¥{order.totalAmount.toFixed(2)}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Alert
            message="退货说明"
            description="请如实填写退货原因并上传照片凭证。系统将根据商品保质期剩余比例和损耗类型自动判定是否接受退货。"
            type="warning"
            showIcon
          />
        </Card>

        {selectedOrder && (
          <Card style={{ marginBottom: '16px' }} title="订单信息">
            <Descriptions size="small" column={2}>
              <Descriptions.Item label="订单号">{selectedOrder.orderNo}</Descriptions.Item>
              <Descriptions.Item label="配送日期">{dayjs(selectedOrder.deliveryDate).format('YYYY-MM-DD')}</Descriptions.Item>
              <Descriptions.Item label="订单金额">¥{selectedOrder.totalAmount.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="商品数量">
                {selectedOrder.items.reduce((sum, i) => sum + i.quantity, 0)} 份
              </Descriptions.Item>
            </Descriptions>
          </Card>
        )}

        {selectedOrder && (
          <Card style={{ marginBottom: '16px' }} title="退货商品">
            {returnItems.length > 0 ? (
              <Table
                columns={columns}
                dataSource={returnItems}
                rowKey="dishId"
                pagination={false}
                scroll={{ x: 1000 }}
              />
            ) : (
              <Alert message="请先选择订单" type="info" />
            )}
          </Card>
        )}

        {selectedOrder && (
          <Card style={{ marginBottom: '16px' }}>
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} md={16}>
                <div style={{ 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                  borderRadius: '8px',
                  padding: '20px',
                  color: 'white'
                }}>
                  <h4 style={{ color: 'white', marginBottom: '12px' }}>退货汇总</h4>
                  <Space size="large">
                    <div>
                      <div style={{ fontSize: '12px', opacity: 0.9 }}>退货商品种类</div>
                      <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{validItems.length} 种</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', opacity: 0.9 }}>退货总数量</div>
                      <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{totalQuantity} 份</div>
                    </div>
                  </Space>
                </div>
              </Col>
              <Col xs={24} md={8} style={{ textAlign: 'right' }}>
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Button size="large" onClick={() => navigate('/returns')}>取消</Button>
                  <Button
                    type="primary"
                    size="large"
                    htmlType="submit"
                    loading={submitting}
                    disabled={totalQuantity === 0}
                    block
                  >
                    提交退货申请
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        )}
      </Form>
    </div>
  );
};

export default CreateReturn;
