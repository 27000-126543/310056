import React, { useState } from 'react';
import { Form, Input, Button, Select, message } from 'antd';
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store';
import { roleLabels } from '../types';

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const [role, setRole] = useState<string>('store_manager');

  const handleLogin = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('登录成功');
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (username: string) => {
    setLoading(true);
    try {
      await login(username, '123456');
      message.success('登录成功');
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>🍽️ 中央厨房配送管理系统</h1>
        <p className="subtitle">大型连锁餐饮品牌智能管理平台</p>
        
        <Form
          name="login"
          initialValues={{ username: 'store1', password: '123456' }}
          onFinish={handleLogin}
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input 
              prefix={<UserOutlined />} 
              placeholder="用户名" 
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              icon={<LoginOutlined />}
              size="large"
              style={{ height: '48px', fontSize: '16px' }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #f0f0f0' }}>
          <p style={{ color: '#999', marginBottom: '12px', fontSize: '13px' }}>快速登录测试账号:</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            <Button size="small" onClick={() => quickLogin('purchase')}>
              {roleLabels.purchase}
            </Button>
            <Button size="small" onClick={() => quickLogin('production')}>
              {roleLabels.production}
            </Button>
            <Button size="small" onClick={() => quickLogin('logistics')}>
              {roleLabels.logistics}
            </Button>
            <Button size="small" onClick={() => quickLogin('finance')}>
              {roleLabels.finance}
            </Button>
            <Button size="small" onClick={() => quickLogin('store1')}>
              朝阳门店店长
            </Button>
            <Button size="small" onClick={() => quickLogin('store2')}>
              中关村店店长
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
