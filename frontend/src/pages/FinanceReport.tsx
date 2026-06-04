import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, Card, Select, message, Empty, Row, Col, Statistic, Descriptions, List, Tooltip, Alert } from 'antd';
import { ReloadOutlined, PlusOutlined, EyeOutlined, BarChartOutlined, ArrowUpOutlined, ArrowDownOutlined, DownloadOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { FinanceReport } from '../types';
import dayjs from 'dayjs';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const { Option } = Select;

const COLORS = ['#1677ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#13c2c2'];

const FinanceReportPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<FinanceReport[]>([]);
  const [detailModal, setDetailModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<FinanceReport | null>(null);
  const [monthFilter, setMonthFilter] = useState<string>('');

  useEffect(() => {
    loadReports();
  }, [monthFilter]);

  const loadReports = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (monthFilter) params.reportMonth = monthFilter;
      
      const response = await api.finance.getReports(params);
      setReports(response.data);
    } catch (error) {
      message.error('加载财务报表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const lastMonth = dayjs().subtract(1, 'month').format('YYYY-MM');
      await api.finance.generateReport(lastMonth);
      message.success(`${lastMonth} 月度报表生成成功`);
      loadReports();
    } catch (error) {
      message.error('生成报表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (report: FinanceReport) => {
    try {
      const response = await api.finance.getReport(report._id);
      setSelectedReport(response.data);
      setDetailModal(true);
    } catch (error) {
      message.error('加载报表详情失败');
    }
  };

  const getTrendData = () => {
    return reports.slice(0, 6).reverse().map(r => ({
      month: r.reportMonth,
      配送成本: r.overallDeliveryCost,
      损耗率: r.overallLossRate,
      毛利率: r.overallGrossMargin
    }));
  };

  const columns = [
    {
      title: '报表编号',
      dataIndex: 'reportNo',
      key: 'reportNo',
      width: 150,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>
    },
    {
      title: '统计月份',
      dataIndex: 'reportMonth',
      key: 'reportMonth',
      width: 120,
      render: (text: string) => {
        const [year, month] = text.split('-');
        return `${year}年${parseInt(month)}月`;
      }
    },
    {
      title: '门店数量',
      dataIndex: 'storeReports',
      key: 'storeCount',
      render: (stores: any[]) => stores.length
    },
    {
      title: '总配送成本',
      dataIndex: 'overallDeliveryCost',
      key: 'overallDeliveryCost',
      render: (value: number) => <strong>¥{value.toFixed(2)}</strong>
    },
    {
      title: '平均损耗率',
      dataIndex: 'overallLossRate',
      key: 'overallLossRate',
      render: (value: number) => (
        <Tag color={value > 5 ? 'red' : value > 2 ? 'orange' : 'green'}>
          {value.toFixed(2)}%
        </Tag>
      )
    },
    {
      title: '平均毛利率',
      dataIndex: 'overallGrossMargin',
      key: 'overallGrossMargin',
      render: (value: number) => (
        <Tag color={value > 50 ? 'green' : value > 30 ? 'blue' : 'orange'}>
          {value.toFixed(2)}%
        </Tag>
      )
    },
    {
      title: '生成时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_: any, record: FinanceReport) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          <Tooltip title="下载报表">
            <Button type="link" size="small" icon={<DownloadOutlined />}>
              下载
            </Button>
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>财务报表</h2>
        <Space>
          <Select
            placeholder="选择月份"
            style={{ width: 150 }}
            allowClear
            value={monthFilter || undefined}
            onChange={setMonthFilter}
          >
            {Array.from({ length: 12 }, (_, i) => {
              const d = dayjs().subtract(i, 'month');
              return (
                <Option key={d.format('YYYY-MM')} value={d.format('YYYY-MM')}>
                  {d.format('YYYY年MM月')}
                </Option>
              );
            })}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleGenerateReport} loading={loading}>
            生成月度报表
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadReports} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Alert
        message="自动报表说明"
        description="总部财务每月1号自动统计各门店的配送成本、原材料损耗率和菜品毛利率，生成多维对比分析报表并推送管理层。"
        type="info"
        showIcon
        style={{ marginBottom: '16px' }}
      />

      {reports.length > 0 && (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="最新月份配送成本"
                  value={reports[0].overallDeliveryCost}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#1677ff' }}
                  prefixCls="ant-statistic"
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="平均损耗率"
                  value={reports[0].overallLossRate}
                  precision={2}
                  suffix="%"
                  valueStyle={{ color: reports[0].overallLossRate > 5 ? '#ff4d4f' : '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="平均毛利率"
                  value={reports[0].overallGrossMargin}
                  precision={2}
                  suffix="%"
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="门店数量"
                  value={reports[0].storeReports.length}
                  suffix="家"
                  valueStyle={{ color: '#722ed1' }}
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
            <Col xs={24} lg={12}>
              <Card title="趋势分析" className="chart-container">
                <div style={{ height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getTrendData()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <RechartsTooltip />
                      <Legend />
                      <Line yAxisId="left" type="monotone" dataKey="毛利率" stroke="#52c41a" strokeWidth={2} />
                      <Line yAxisId="left" type="monotone" dataKey="损耗率" stroke="#ff4d4f" strokeWidth={2} />
                      <Line yAxisId="right" type="monotone" dataKey="配送成本" stroke="#1677ff" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="门店对比" className="chart-container">
                <div style={{ height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reports[0]?.storeReports.slice(0, 5).map(sr => ({
                      name: (sr.storeId as any)?.name?.slice(0, 4),
                      毛利率: sr.grossMargin,
                      损耗率: sr.materialLossRate,
                      配送成本: sr.deliveryCost / 100
                    })) || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="毛利率" fill="#52c41a" />
                      <Bar dataKey="损耗率" fill="#faad14" />
                      <Bar dataKey="配送成本" fill="#1677ff" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
          </Row>

          {reports[0] && (
            <Card title="各门店雷达图" className="chart-container" style={{ marginBottom: '16px' }}>
              <div style={{ height: '350px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={reports[0].storeReports.slice(0, 6).map((sr, idx) => ({
                    subject: (sr.storeId as any)?.name?.slice(0, 4) || `门店${idx + 1}`,
                    毛利率: sr.grossMargin,
                    损耗控制: 100 - sr.materialLossRate,
                    配送效率: Math.max(0, 100 - sr.deliveryCost / 50),
                    销售业绩: Math.min(100, sr.salesAmount / 1000),
                    成本控制: Math.max(0, 100 - (sr.costAmount / sr.salesAmount) * 100)
                  }))}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="毛利率" dataKey="毛利率" stroke="#52c41a" fill="#52c41a" fillOpacity={0.6} />
                    <Radar name="损耗控制" dataKey="损耗控制" stroke="#faad14" fill="#faad14" fillOpacity={0.6} />
                    <Radar name="配送效率" dataKey="配送效率" stroke="#1677ff" fill="#1677ff" fillOpacity={0.6} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </>
      )}

      <Card title="报表列表">
        {reports.length > 0 ? (
          <Table
            columns={columns}
            dataSource={reports}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        ) : (
          <Empty description="暂无财务报表，点击上方按钮生成" />
        )}
      </Card>

      <Modal
        title="月度财务报表详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        width={1000}
        footer={[
          <Button key="download" icon={<DownloadOutlined />}>下载报表</Button>,
          <Button key="close" onClick={() => setDetailModal(false)}>关闭</Button>
        ]}
      >
        {selectedReport && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="报表编号">{selectedReport.reportNo}</Descriptions.Item>
              <Descriptions.Item label="统计月份">
                {selectedReport.reportMonth.replace('-', '年')}月
              </Descriptions.Item>
              <Descriptions.Item label="总配送成本">
                <strong style={{ color: '#1677ff' }}>¥{selectedReport.overallDeliveryCost.toFixed(2)}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="平均损耗率">
                <Tag color={selectedReport.overallLossRate > 5 ? 'red' : 'green'}>
                  {selectedReport.overallLossRate.toFixed(2)}%
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="平均毛利率">
                <Tag color="green">{selectedReport.overallGrossMargin.toFixed(2)}%</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="生成时间">
                {dayjs(selectedReport.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            </Descriptions>

            <div className="report-summary">
              {selectedReport.storeReports.map((sr, idx) => (
                <div key={idx} className="report-card">
                  <h4 style={{ marginBottom: '12px' }}>
                    {(sr.storeId as any)?.name || `门店${idx + 1}`}
                  </h4>
                  <Row gutter={[8, 8]}>
                    <Col span={12}>
                      <div style={{ color: '#666', fontSize: '12px' }}>销售额</div>
                      <div style={{ fontSize: '18px', fontWeight: 'bold' }}>¥{sr.salesAmount.toFixed(2)}</div>
                    </Col>
                    <Col span={12}>
                      <div style={{ color: '#666', fontSize: '12px' }}>成本</div>
                      <div style={{ fontSize: '18px', fontWeight: 'bold' }}>¥{sr.costAmount.toFixed(2)}</div>
                    </Col>
                    <Col span={12}>
                      <div style={{ color: '#666', fontSize: '12px' }}>配送成本</div>
                      <div style={{ fontSize: '16px', color: '#1677ff' }}>¥{sr.deliveryCost.toFixed(2)}</div>
                    </Col>
                    <Col span={12}>
                      <div style={{ color: '#666', fontSize: '12px' }}>损耗率</div>
                      <div style={{ fontSize: '16px', color: sr.materialLossRate > 5 ? '#ff4d4f' : '#52c41a' }}>
                        {sr.materialLossRate.toFixed(2)}%
                      </div>
                    </Col>
                    <Col span={24}>
                      <div style={{ color: '#666', fontSize: '12px' }}>毛利率</div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#52c41a' }}>
                        {sr.grossMargin.toFixed(2)}%
                      </div>
                    </Col>
                  </Row>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FinanceReportPage;
