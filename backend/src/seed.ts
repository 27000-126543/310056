import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { UserModel } from './models/User';
import { StoreModel } from './models/Store';
import { SupplierModel } from './models/Supplier';
import { MaterialModel } from './models/Material';
import { DishModel } from './models/Dish';
import { SalesHistoryModel } from './models/OrderProduction';
import dayjs from 'dayjs';

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('数据库连接成功');

    await UserModel.deleteMany({});
    await StoreModel.deleteMany({});
    await SupplierModel.deleteMany({});
    await MaterialModel.deleteMany({});
    await DishModel.deleteMany({});
    await SalesHistoryModel.deleteMany({});

    const password = await bcrypt.hash('123456', 10);

    const users = await UserModel.create([
      {
        username: 'purchase',
        name: '采购管理员',
        role: 'purchase',
        email: 'purchase@restaurant.com',
        phone: '13800000001',
        password
      },
      {
        username: 'production',
        name: '生产管理员',
        role: 'production',
        email: 'production@restaurant.com',
        phone: '13800000002',
        password
      },
      {
        username: 'logistics',
        name: '物流调度员',
        role: 'logistics',
        email: 'logistics@restaurant.com',
        phone: '13800000003',
        password
      },
      {
        username: 'finance',
        name: '财务管理员',
        role: 'finance',
        email: 'finance@restaurant.com',
        phone: '13800000004',
        password
      }
    ]);

    const stores = await StoreModel.create([
      {
        code: 'ST001',
        name: '朝阳门店',
        address: '北京市朝阳区朝阳门外大街1号',
        longitude: 116.428,
        latitude: 39.926,
        phone: '010-12345678',
        status: 'active'
      },
      {
        code: 'ST002',
        name: '海淀中关村店',
        address: '北京市海淀区中关村大街1号',
        longitude: 116.318,
        latitude: 39.984,
        phone: '010-87654321',
        status: 'active'
      },
      {
        code: 'ST003',
        name: '西城金融街店',
        address: '北京市西城区金融街1号',
        longitude: 116.365,
        latitude: 39.917,
        phone: '010-11112222',
        status: 'active'
      },
      {
        code: 'ST004',
        name: '东城王府井店',
        address: '北京市东城区王府井大街1号',
        longitude: 116.419,
        latitude: 39.913,
        phone: '010-33334444',
        status: 'active'
      },
      {
        code: 'ST005',
        name: '朝阳国贸店',
        address: '北京市朝阳区建国门外大街1号',
        longitude: 116.460,
        latitude: 39.909,
        phone: '010-55556666',
        status: 'active'
      }
    ]);

    await UserModel.create([
      {
        username: 'store1',
        name: '朝阳门店店长',
        role: 'store_manager',
        storeId: stores[0]._id,
        email: 'store1@restaurant.com',
        phone: '13800000011',
        password
      },
      {
        username: 'store2',
        name: '海淀中关村店店长',
        role: 'store_manager',
        storeId: stores[1]._id,
        email: 'store2@restaurant.com',
        phone: '13800000012',
        password
      },
      {
        username: 'store3',
        name: '西城金融街店店长',
        role: 'store_manager',
        storeId: stores[2]._id,
        email: 'store3@restaurant.com',
        phone: '13800000013',
        password
      },
      {
        username: 'store4',
        name: '东城王府井店店长',
        role: 'store_manager',
        storeId: stores[3]._id,
        email: 'store4@restaurant.com',
        phone: '13800000014',
        password
      },
      {
        username: 'store5',
        name: '朝阳国贸店店长',
        role: 'store_manager',
        storeId: stores[4]._id,
        email: 'store5@restaurant.com',
        phone: '13800000015',
        password
      }
    ]);

    await StoreModel.findByIdAndUpdate(stores[0]._id, { managerId: (users[0] as any)._id });
    await StoreModel.findByIdAndUpdate(stores[1]._id, { managerId: (users[1] as any)._id });

    const suppliers = await SupplierModel.create([
      {
        code: 'SUP001',
        name: '北京鲜蔬配送有限公司',
        contact: '张经理',
        phone: '13900000001',
        address: '北京市丰台区农产品批发市场',
        status: 'active'
      },
      {
        code: 'SUP002',
        name: '优质肉品供应商',
        contact: '李经理',
        phone: '13900000002',
        address: '北京市大兴区肉类加工厂',
        status: 'active'
      },
      {
        code: 'SUP003',
        name: '粮油调料批发中心',
        contact: '王经理',
        phone: '13900000003',
        address: '北京市朝阳区粮油市场',
        status: 'active'
      }
    ]);

    const materials = await MaterialModel.create([
      {
        code: 'MAT001',
        name: '五花肉',
        category: '肉类',
        unit: 'kg',
        brand: '优质肉品',
        specification: '500g/袋',
        unitPrice: 45,
        shelfLife: 7,
        supplierId: suppliers[1]._id,
        status: 'active'
      },
      {
        code: 'MAT002',
        name: '鸡胸肉',
        category: '肉类',
        unit: 'kg',
        brand: '优质肉品',
        specification: '1kg/袋',
        unitPrice: 28,
        shelfLife: 7,
        supplierId: suppliers[1]._id,
        status: 'active'
      },
      {
        code: 'MAT003',
        name: '大白菜',
        category: '蔬菜',
        unit: 'kg',
        brand: '北京鲜蔬',
        specification: '整颗',
        unitPrice: 4,
        shelfLife: 5,
        supplierId: suppliers[0]._id,
        status: 'active'
      },
      {
        code: 'MAT004',
        name: '西红柿',
        category: '蔬菜',
        unit: 'kg',
        brand: '北京鲜蔬',
        specification: '500g/份',
        unitPrice: 8,
        shelfLife: 5,
        supplierId: suppliers[0]._id,
        status: 'active'
      },
      {
        code: 'MAT005',
        name: '鸡蛋',
        category: '禽蛋',
        unit: '个',
        brand: '北京鲜蔬',
        specification: '30枚/盒',
        unitPrice: 1.5,
        shelfLife: 30,
        supplierId: suppliers[0]._id,
        status: 'active'
      },
      {
        code: 'MAT006',
        name: '大米',
        category: '粮油',
        unit: 'kg',
        brand: '五常大米',
        specification: '25kg/袋',
        unitPrice: 6,
        shelfLife: 180,
        supplierId: suppliers[2]._id,
        status: 'active'
      },
      {
        code: 'MAT007',
        name: '食用油',
        category: '粮油',
        unit: 'L',
        brand: '金龙鱼',
        specification: '5L/桶',
        unitPrice: 80,
        shelfLife: 540,
        supplierId: suppliers[2]._id,
        status: 'active'
      },
      {
        code: 'MAT008',
        name: '酱油',
        category: '调料',
        unit: 'ml',
        brand: '海天',
        specification: '500ml/瓶',
        unitPrice: 12,
        shelfLife: 720,
        supplierId: suppliers[2]._id,
        status: 'active'
      }
    ]);

    const dishes = await DishModel.create([
      {
        code: 'DISH001',
        name: '红烧肉',
        category: '热菜',
        unit: '份',
        price: 48,
        cost: 20,
        productionTime: 45,
        shelfLife: 2,
        recipe: [
          { materialId: materials[0]._id, quantity: 0.3 },
          { materialId: materials[7]._id, quantity: 20 }
        ],
        status: 'active'
      },
      {
        code: 'DISH002',
        name: '宫保鸡丁',
        category: '热菜',
        unit: '份',
        price: 38,
        cost: 15,
        productionTime: 25,
        shelfLife: 2,
        recipe: [
          { materialId: materials[1]._id, quantity: 0.25 },
          { materialId: materials[3]._id, quantity: 0.1 }
        ],
        status: 'active'
      },
      {
        code: 'DISH003',
        name: '西红柿炒蛋',
        category: '热菜',
        unit: '份',
        price: 22,
        cost: 8,
        productionTime: 15,
        shelfLife: 1,
        recipe: [
          { materialId: materials[3]._id, quantity: 0.2 },
          { materialId: materials[4]._id, quantity: 2 }
        ],
        status: 'active'
      },
      {
        code: 'DISH004',
        name: '醋溜白菜',
        category: '热菜',
        unit: '份',
        price: 18,
        cost: 6,
        productionTime: 12,
        shelfLife: 1,
        recipe: [
          { materialId: materials[2]._id, quantity: 0.3 },
          { materialId: materials[7]._id, quantity: 15 }
        ],
        status: 'active'
      },
      {
        code: 'DISH005',
        name: '白米饭',
        category: '主食',
        unit: '碗',
        price: 3,
        cost: 1,
        productionTime: 20,
        shelfLife: 1,
        recipe: [
          { materialId: materials[5]._id, quantity: 0.15 }
        ],
        status: 'active'
      }
    ]);

    const weatherConditions = ['晴', '多云', '阴', '小雨', '中雨'];
    const salesHistoryData = [];

    for (let day = 14; day >= 0; day--) {
      const date = dayjs().subtract(day, 'day').startOf('day').toDate();
      const weather = weatherConditions[Math.floor(Math.random() * weatherConditions.length)];
      const temperature = 15 + Math.floor(Math.random() * 20);
      const hasPromotion = day % 7 === 0;

      for (const store of stores) {
        for (const dish of dishes) {
          const baseQuantity = [100, 120, 80, 60, 150][dishes.indexOf(dish)];
          const variation = Math.floor(Math.random() * 40) - 20;
          const weatherFactor = weather.includes('雨') ? 0.7 : 1;
          const promotionFactor = hasPromotion ? 1.3 : 1;
          
          salesHistoryData.push({
            storeId: store._id,
            dishId: dish._id,
            date,
            quantity: Math.max(20, Math.floor((baseQuantity + variation) * weatherFactor * promotionFactor)),
            weather,
            temperature,
            hasPromotion,
            promotionType: hasPromotion ? 'discount' : undefined
          });
        }
      }
    }

    await SalesHistoryModel.create(salesHistoryData);

    console.log('种子数据创建完成！');
    console.log('测试账号:');
    console.log('  采购: purchase / 123456');
    console.log('  生产: production / 123456');
    console.log('  物流: logistics / 123456');
    console.log('  财务: finance / 123456');
    console.log('  门店店长: store1~store5 / 123456');

    process.exit(0);
  } catch (error) {
    console.error('创建种子数据失败:', error);
    process.exit(1);
  }
};

seedDatabase();
