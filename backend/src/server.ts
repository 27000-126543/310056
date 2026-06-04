import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import cron from 'node-cron';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

import { errorHandler } from './middleware/auth';
import { initNotificationService } from './services/notification';
import { generateMonthlyFinanceReport } from './services/financeReport';
import { generateDemandForecast } from './services/demandForecast';

import authRoutes from './routes/auth';
import baseDataRoutes from './routes/baseData';
import orderRoutes from './routes/order';
import productionRoutes from './routes/production';
import deliveryRoutes from './routes/delivery';
import financeRoutes from './routes/finance';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(process.cwd(), uploadDir)));

app.use('/api/auth', authRoutes);
app.use('/api/base', baseDataRoutes);
app.use('/api', orderRoutes);
app.use('/api', productionRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/finance', financeRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '餐饮管理系统后端服务正常' });
});

app.use(errorHandler);

initNotificationService(io);

io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  socket.on('join', (userId: string) => {
    socket.join(`user_${userId}`);
    console.log(`用户 ${userId} 加入房间`);
  });

  socket.on('join-role', (role: string) => {
    socket.join(`role_${role}`);
    console.log(`角色 ${role} 加入房间`);
  });

  socket.on('disconnect', () => {
    console.log('用户断开:', socket.id);
  });
});

cron.schedule('0 0 1 * *', async () => {
  console.log('开始生成月度财务报表...');
  try {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const reportMonth = lastMonth.toISOString().slice(0, 7);
    await generateMonthlyFinanceReport(reportMonth);
    console.log('月度财务报表生成完成');
  } catch (error) {
    console.error('生成月度财务报表失败:', error);
  }
});

cron.schedule('0 0 20 * *', async () => {
  console.log('开始生成明日需求预测...');
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await generateDemandForecast(tomorrow, { condition: '晴', temperature: 25 }, []);
    console.log('需求预测生成完成');
  } catch (error) {
    console.error('生成需求预测失败:', error);
  }
});

const PORT = process.env.PORT || 3001;

mongoose.connect(process.env.MONGODB_URI!)
  .then(() => {
    console.log('数据库连接成功');
    server.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`API文档: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((error) => {
    console.error('数据库连接失败:', error);
    process.exit(1);
  });
