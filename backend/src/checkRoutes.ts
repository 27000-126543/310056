import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { DeliveryRouteModel } from './models/DeliveryFinance';
import dayjs from 'dayjs';

dotenv.config();

const checkRoutes = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('数据库连接成功');
    
    const today = new Date();
    const startOfDay = dayjs(today).startOf('day').toDate();
    const endOfDay = dayjs(today).endOf('day').toDate();
    
    console.log('查询创建时间范围:', startOfDay, '到', endOfDay);
    
    const allRoutes = await DeliveryRouteModel.find({});
    console.log('\n所有路线数量:', allRoutes.length);
    allRoutes.forEach((r: any) => {
      console.log(`  - ${r.routeNo}: 创建时间 ${r.createdAt}, 状态 ${r.status}, 门店数 ${r.stores?.length || 0}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('检查失败:', error);
    process.exit(1);
  }
};

checkRoutes();
