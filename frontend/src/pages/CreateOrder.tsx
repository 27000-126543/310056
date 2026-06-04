import React, { useState, useEffect } from 'react';
import { Card, Form, Input, DatePicker, Table, Button, Space, InputNumber, message, Row, Col, Statistic, Tag, Alert } from 'antd';
import { ReloadOutlined, ShoppingCartOutlined, CloudOutlined, ThunderboltOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store';
import { DemandForecastItem, Dish } from '../types';
import dayjs from 'dayjs';

const { TextArea } = Input;

interface OrderItem {
  dishId: string;
  name: string;
  forecastQuantity: number;
  quantity: number;
  price: number;
  unit: string;
}

const CreateOrder: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forecast, setForecast] = useState<DemandForecastItem[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [forecastDate, setForecastDate] = useState(dayjs().add(1, 'day'));
  const [weather, setWeather] = useState('晴');
  const [temperature, setTemperature] = useState(25);

  useEffect(() => {
    loadDishes();
  }, []);

  useEffect(() => {
    if (dishes.length > 0) {
      loadForecast();
    }
  }, [forecastDate, dishes]);

  const loadDishes = async () => {
    try {
      const response = await api.base.getDishes('active');
      setDishes(response.data);
    } catch (error) {
      message.error('加载菜品列表失败');
    }
  };

  const loadForecast = async () => {
    setLoading(true);
    try {
      const storeId = user?.storeId;
      const response = await api.orders.getForecast(storeId, forecastDate.format('YYYY-MM-DD'));
      const forecastData = response.data;

      if (forecastData.length === 0) {
        if (storeId) {
          await api.orders.generateForecast(storeId, {
            forecastDate: forecastDate.format('YYYY-MM-DD'),
            weather,
            temperature,
            promotions: []
          });
          const newResponse = await api.orders.getForecast(storeId, forecastDate.format('YYYY-MM-DD'));
          setForecast(newResponse.data);
          initializeOrderItems(newResponse.data);
        }
      } else {
        setForecast(forecastData);
        initializeOrderItems(forecastData);
      }
    } catch (error) {
      message.error('加载需求预测失败');
      initializeOrderItems([]);
    } finally {
      setLoading(false);
    }
  };

  const initializeOrderItems = (forecastData: DemandForecastItem[]) => {
    const items: OrderItem[] = dishes.map(dish => {
      const forecastItem = forecastData.find(f => (f.dishId as any)._id === dish._id);
      return {
        dishId: dish._id,
        name: dish.name,
        forecastQuantity: forecastItem?.forecastQuantity || 0,
        quantity: forecastItem?.forecastQuantity || 0,
        price: dish.price,
        unit: dish.unit
      };
    });
    setOrderItems(items);
  };

  const handleQuantityChange = (index: number, value: number) => {
    const newItems = [...orderItems];
    newItems[index].quantity = value || 0;
    setOrderItems(newItems);
  };

  const handleApplyForecast = () => {
    const newItems = orderItems.map(item => ({
      ...item,
      quantity: item.forecastQuantity
    }));
    setOrderItems(newItems);
    message.success('已应用预测数量');
  };

  const handleClearAll = () => {
    const newItems = orderItems.map(item => ({ ...item, quantity: 0 }));
    setOrderItems(newItems);
  };

  const totalAmount = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalQuantity = orderItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmit = async (values: any) => {
    const validItems = orderItems.filter(item => item.quantity > 0);
    
    if (validItems.length === 0) {
      message.error('请至少选择一个菜品');
      return;
    }

    setSubmitting(true);
    try {
      await api.orders.createOrder({
        storeId: user?.storeId,
        deliveryDate: values.deliveryDate.format('YYYY-MM-DD'),
        remark: values.remark,
        items: validItems.map(item => ({
          dishId: item.dishId,
          quantity: item.quantity
        }))
      });

      message.success('订单提交成功');
      navigate('/orders');
    } catch (error: any) {
      message.error(error.response?.data?.message || '订单提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '菜品名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (text: string, record: OrderItem) => {
        const forecastItem = forecast.find(f => (f.dishId as any)._id === record.dishId);
        return (
          <div>
            <div>{text}</div>
            {forecastItem && (
              <div style={{ marginTop: '4px' }}>
                {forecastItem.weatherFactor !== 1 && (
                  <Tag className="factor-tag weather">天气 {forecastItem.weatherFactor}x</Tag>
                )}
                {forecastItem.promotionFactor !== 1 && (
                  <Tag className="factor-tag promotion">促销 {forecastItem.promotionFactor}x</Tag>
                )}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: '单价',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (value: number) => `¥${value.toFixed(2)}`
    },
    {
      title: '单位',
      dataIndex: 'unit',
      key: 'unit',
      width: 80
    },
    {
      title: '预测数量',
      dataIndex: 'forecastQuantity',
      key: 'forecastQuantity',
      width: 120,
      render: (value: number, record: OrderItem) => {
        const forecastItem = forecast.find(f => (f.dishId as any)._id === record.dishId);
        return (
          <div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1677ff' }}>
              {value}
            </div>
            {forecastItem && (
              <div style={{ fontSize: '12px', color: '#999' }}>
                历史平均: {forecastItem.historicalQuantity}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: '订购数量',
      key: 'quantity',
      width: 180,
      render: (_: any, record: OrderItem, index: number) => (
        <InputNumber
          min={0}
          max={999}
          value={record.quantity}
          onChange={(value) => handleQuantityChange(index, value as number)}
          style={{ width: '100%' }}
          size="large"
        />
      )
    },
    {
      title: '小计',
      key: 'subtotal',
      width: 120,
      render: (_: any, record: OrderItem) => (
        <strong style={{ color: '#f5222d' }}>
          ¥{(record.price * record.quantity).toFixed(2)}
        </strong>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>创建订单</h2>
        <Button onClick={() => navigate('/orders')}>返回列表</Button>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          deliveryDate: dayjs().add(1, 'day')
        }}
      >
        <Card style={{ marginBottom: '16px' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              <Form.Item
                name="deliveryDate"
                label="配送日期"
                rules={[{ required: true, message: '请选择配送日期' }]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  disabledDate={(current) => current && current < dayjs().startOf('day')}
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="预测参考日期">
                <DatePicker
                  value={forecastDate}
                  onChange={(date) => setForecastDate(date || dayjs())}
                  style={{ width: '100%' }}
                  size="large"
                  disabledDate={(current) => current && current < dayjs().startOf('day')}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label=" ">
                <Space>
                  <Button icon={<ReloadOutlined />} onClick={loadForecast} loading={loading}>
                    刷新预测
                  </Button>
                  <Button type="primary" icon={<ThunderboltOutlined />} onClick={handleApplyForecast}>
                    应用预测
                  </Button>
                  <Button onClick={handleClearAll}>清空</Button>
                </Space>
              </Form.Item>
            </Col>
          </Row>

          <Alert
            message="智能需求预测说明"
            description={
              <div>
                <p><CloudOutlined /> 当前天气: <strong>{weather}</strong>，气温: <strong>{temperature}°C</strong></p>
                <p>系统根据各门店历史销量、促销活动和天气数据自动预测每种菜品的需求量。您可以直接应用预测数量，或手动调整。</p>
              </div>
            }
            type="info"
            showIcon
          />
        </Card>

        <Card style={{ marginBottom: '16px' }}>
          <Table
            columns={columns}
            dataSource={orderItems}
            rowKey="dishId"
            loading={loading}
            pagination={false}
            scroll={{ x: 800 }}
          />
        </Card>

        <Card style={{ marginBottom: '16px' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Form.Item
                name="remark"
                label="备注"
              >
                <TextArea rows={3} placeholder="如有特殊要求请在此说明..." maxLength={500} showCount />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <div style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                borderRadius: '8px',
                padding: '24px',
                color: 'white',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center'
              }}>
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Statistic
                      title="菜品种类"
                      value={orderItems.filter(i => i.quantity > 0).length}
                      suffix="种"
                      valueStyle={{ color: 'white' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="总数量"
                      value={totalQuantity}
                      suffix="份"
                      valueStyle={{ color: 'white' }}
                    />
                  </Col>
                  <Col span={24}>
                    <Statistic
                      title="订单总金额"
                      value={totalAmount}
                      prefix="¥"
                      precision={2}
                      valueStyle={{ color: 'white', fontSize: '32px' }}
                    />
                  </Col>
                </Row>
              </div>
            </Col>
          </Row>
        </Card>

        <div style={{ textAlign: 'right' }}>
          <Space size="large">
            <Button size="large" onClick={() => navigate('/orders')}>取消</Button>
            <Button
              type="primary"
              size="large"
              htmlType="submit"
              loading={submitting}
              icon={<ShoppingCartOutlined />}
              disabled={totalQuantity === 0}
            >
              提交订单
            </Button>
          </Space>
        </div>
      </Form>
    </div>
  );
};

export default CreateOrder;
