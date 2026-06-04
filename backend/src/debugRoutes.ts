import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { StoreOrderModel } from './models/OrderProduction';
import { StoreModel } from './models/Store';
import { optimizeDeliveryRoutes } from './services/routeOptimization';
import dayjs from 'dayjs';

dotenv.config();

const debugRoutes = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('数据库连接成功');
    
    const deliveryDate = new Date('2026-06-05');
    const startOfDay = dayjs(deliveryDate).startOf('day').toDate();
    const endOfDay = dayjs(deliveryDate).endOf('day').toDate();
    
    console.log('查询日期范围:', startOfDay, '到', endOfDay);
    
    const orders = await StoreOrderModel.find({
      status: 'confirmed',
      deliveryDate: {
        $gte: startOfDay,
        $lt: endOfDay
      }
    });
    
    console.log('\n找到订单数量:', orders.length);
    console.log('订单详情:');
    orders.forEach((o: any) => {
      console.log(`  - 订单号: ${o.orderNo}, 门店: ${o.storeId}, 配送日期: ${o.deliveryDate}, 状态: ${o.status}`);
    });
    
    if (orders.length > 0) {
      const storeIds = [...new Set(orders.map((o: any) => o.storeId.toString()))];
      console.log('\n涉及门店ID:', storeIds);
      
      const stores = await StoreModel.find({ _id: { $in: storeIds } });
      console.log('门店信息:');
      stores.forEach((s: any) => {
        console.log(`  - ${s.name}: (${s.longitude}, ${s.latitude})`);
      });
      
      console.log('\n=== 开始调用路线优化 ===');
      await optimizeDeliveryRoutes(deliveryDate, 'normal');
      console.log('路线优化完成');
    }
    
    console.log('\n✅ 调试完成！');
    process.exit(0);
  } catch (error) {
    console.error('调试失败:', error);
    process.exit(1);
  }
};

debugRoutes();
