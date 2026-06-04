import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { autoJudgeReturn, calculateExpiryRatio, classifyLossType } from './services/returnJudgement';
import { InventoryModel } from './models/Inventory';
import { DishModel } from './models/Dish';
import dayjs from 'dayjs';

dotenv.config();

const testReturnJudgement = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('数据库连接成功');

    const dishes = await DishModel.find({});
    console.log(`\n找到 ${dishes.length} 道菜品`);
    dishes.forEach(d => console.log(`  - ${d.name}: 保质期 ${d.shelfLife} 天`));

    const inventoryItems = await InventoryModel.find({ type: 'product' }).limit(5);
    console.log(`\n找到 ${inventoryItems.length} 条库存记录`);

    console.log('\n========== 测试1: 计算保质期剩余比例 ==========');
    const testDates = [
      { name: '明天过期', days: 1, shelfLife: 3 },
      { name: '保质期过半', days: 2, shelfLife: 4 },
      { name: '刚生产', days: 5, shelfLife: 5 },
      { name: '已过期', days: -1, shelfLife: 3 },
    ];
    
    for (const test of testDates) {
      const expiryDate = dayjs().add(test.days, 'day').toDate();
      const ratio = calculateExpiryRatio(expiryDate, test.shelfLife);
      console.log(`  ${test.name}: 剩余 ${Math.round(ratio * 100)}%`);
    }

    console.log('\n========== 测试2: 损耗类型分类 ==========');
    const testReasons = [
      '菜变质了，有异味',
      '包装破损，漏汤了',
      '数量不对，少了2份',
      '送错菜了',
      '味道不对',
      '其他问题',
    ];
    
    for (const reason of testReasons) {
      const lossType = classifyLossType(reason, 0.5);
      console.log(`  原因「${reason}」→ 类型: ${lossType}`);
    }

    console.log('\n========== 测试3: 完整退货智能判定 ==========');
    
    if (inventoryItems.length > 0 && dishes.length > 0) {
      const testCases = [
        {
          name: '质量问题退货',
          item: inventoryItems[0],
          dish: dishes[0],
          reason: '菜变质了，有异味',
          quantity: 5
        },
        {
          name: '临期商品退货',
          item: inventoryItems[0],
          dish: dishes[0],
          reason: '商品快过期了',
          quantity: 10
        },
        {
          name: '包装破损退货',
          item: inventoryItems[0],
          dish: dishes[0],
          reason: '包装破损了',
          quantity: 3
        },
        {
          name: '少量普通退货（拒绝）',
          item: inventoryItems[0],
          dish: dishes[0],
          reason: '不想要了',
          quantity: 2
        }
      ];

      for (const testCase of testCases) {
        console.log(`\n测试场景: ${testCase.name}`);
        console.log(`  菜品: ${testCase.dish.name}, 数量: ${testCase.quantity}, 原因: ${testCase.reason}`);
        
        try {
          const decision = await autoJudgeReturn({
            dishId: testCase.item.itemId.toString(),
            batchNo: testCase.item.batchNo,
            quantity: testCase.quantity,
            reason: testCase.reason
          });
          
          console.log(`  判定结果: ${decision.accepted ? '✅ 接受' : '❌ 拒绝'}`);
          console.log(`  判定原因: ${decision.reason}`);
          console.log(`  保质期剩余: ${Math.round(decision.expiryRatio * 100)}%`);
          console.log(`  损耗类型: ${decision.lossType}`);
        } catch (error) {
          console.log(`  判定出错: ${(error as Error).message}`);
        }
      }
    }

    console.log('\n✅ 退货智能判定测试完成！');
    process.exit(0);
  } catch (error) {
    console.error('测试失败:', error);
    process.exit(1);
  }
};

testReturnJudgement();
