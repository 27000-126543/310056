import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { InventoryModel } from './models/Inventory';
import { DishModel } from './models/Dish';
import { StoreModel } from './models/Store';
import dayjs from 'dayjs';

dotenv.config();

const createTestInventory = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('数据库连接成功');

    const dishes = await DishModel.find({});
    const stores = await StoreModel.find({});
    
    if (dishes.length === 0) {
      console.log('没有菜品数据，请先运行种子数据脚本');
      process.exit(1);
    }

    console.log(`找到 ${dishes.length} 道菜品`);
    console.log(`找到 ${stores.length} 家门店`);

    await InventoryModel.deleteMany({ type: 'product' });
    console.log('已清空成品库存');

    const inventoryItems = [];
    
    for (const dish of dishes) {
      inventoryItems.push({
        type: 'product',
        itemId: dish._id,
        batchNo: `BATCH-${dish.code}-${Date.now()}`,
        quantity: 100 + Math.floor(Math.random() * 200),
        unit: dish.unit,
        productionDate: dayjs().toDate(),
        expiryDate: dayjs().add(dish.shelfLife, 'day').toDate(),
        location: '中央厨房-成品库',
        status: 'normal'
      });

      inventoryItems.push({
        type: 'product',
        itemId: dish._id,
        batchNo: `BATCH-${dish.code}-OLD-${Date.now()}`,
        quantity: 20,
        unit: dish.unit,
        productionDate: dayjs().subtract(Math.floor(dish.shelfLife * 0.8), 'day').toDate(),
        expiryDate: dayjs().add(Math.floor(dish.shelfLife * 0.2), 'day').toDate(),
        location: '中央厨房-成品库',
        status: 'expiring'
      });
    }

    await InventoryModel.create(inventoryItems);
    console.log(`\n✅ 创建了 ${inventoryItems.length} 条库存记录`);
    
    console.log('\n库存清单:');
    const createdItems = await InventoryModel.find({ type: 'product' })
      .populate('itemId', 'name code shelfLife');
    
    for (const item of createdItems) {
      const daysRemaining = dayjs(item.expiryDate).diff(dayjs(), 'day');
      const expiryRatio = daysRemaining / (item.itemId as any).shelfLife;
      console.log(`  - ${(item.itemId as any).name} (${item.batchNo}): ${item.quantity}${item.unit}, 剩余 ${daysRemaining} 天 (${Math.round(expiryRatio * 100)}%)`);
    }

    console.log('\n✅ 测试库存数据创建完成！');
    process.exit(0);
  } catch (error) {
    console.error('创建测试库存失败:', error);
    process.exit(1);
  }
};

createTestInventory();
