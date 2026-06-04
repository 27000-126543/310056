import { StoreOrderModel } from '../models/OrderProduction';
import { InventoryModel } from '../models/Inventory';
import { DeliveryTaskModel, FinanceReportModel } from '../models/DeliveryFinance';
import { StoreModel } from '../models/Store';
import { calculateDeliveryCost } from '../services/routeOptimization';
import { generateOrderNo } from '../utils/generator';
import dayjs from 'dayjs';

interface StoreFinanceData {
  storeId: string;
  salesAmount: number;
  costAmount: number;
  deliveryCost: number;
  materialLoss: number;
  totalMaterialUsed: number;
}

export const generateMonthlyFinanceReport = async (reportMonth: string): Promise<void> => {
  const yearMonth = reportMonth || dayjs().subtract(1, 'month').format('YYYY-MM');
  const startDate = dayjs(yearMonth + '-01').startOf('day').toDate();
  const endDate = dayjs(startDate).endOf('month').toDate();

  const stores = await StoreModel.find({ status: 'active' });
  const storeFinanceData: Map<string, StoreFinanceData> = new Map();

  for (const store of stores) {
    storeFinanceData.set(store._id.toString(), {
      storeId: store._id.toString(),
      salesAmount: 0,
      costAmount: 0,
      deliveryCost: 0,
      materialLoss: 0,
      totalMaterialUsed: 0
    });
  }

  const completedOrders = await StoreOrderModel.find({
    status: 'completed',
    createdAt: {
      $gte: startDate,
      $lte: endDate
    }
  }).populate('items.dishId', 'cost price');

  for (const order of completedOrders) {
    const storeId = order.storeId.toString();
    const data = storeFinanceData.get(storeId);
    if (data) {
      for (const item of order.items) {
        const dish = item.dishId as any;
        if (dish) {
          data.salesAmount += item.price * item.quantity;
          data.costAmount += dish.cost * item.quantity;
        }
      }
    }
  }

  const deliveryTasks = await DeliveryTaskModel.find({
    status: 'delivered',
    deliveredAt: {
      $gte: startDate,
      $lte: endDate
    }
  }).populate('routeId', 'totalDistance');

  for (const task of deliveryTasks) {
    const storeId = task.storeId.toString();
    const data = storeFinanceData.get(storeId);
    const route = task.routeId as any;
    if (data && route) {
      const totalWeight = task.items.reduce((sum, item) => sum + item.quantity, 0);
      data.deliveryCost += calculateDeliveryCost(route.totalDistance, totalWeight);
    }
  }

  const materialInventoryRecords = await InventoryModel.find({
    type: 'material',
    status: 'expired'
  });

  for (const item of materialInventoryRecords) {
    const totalMaterialUsed = await InventoryModel.aggregate([
      {
        $match: {
          type: 'material',
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$quantity' }
        }
      }
    ]);

    const totalUsed = totalMaterialUsed[0]?.total || 1;
    const lossAmount = (item.quantity / totalUsed) * 100;

    for (const [storeId, data] of storeFinanceData) {
      data.materialLoss += lossAmount;
      data.totalMaterialUsed++;
    }
  }

  const storeReports = [];
  let totalDeliveryCost = 0;
  let totalLossRate = 0;
  let totalGrossMargin = 0;
  let validStores = 0;

  for (const [storeId, data] of storeFinanceData) {
    const deliveryCost = data.deliveryCost;
    const lossRate = data.totalMaterialUsed > 0 ? (data.materialLoss / data.totalMaterialUsed) : 0;
    const grossMargin = data.salesAmount > 0
      ? ((data.salesAmount - data.costAmount - deliveryCost) / data.salesAmount) * 100
      : 0;

    storeReports.push({
      storeId,
      deliveryCost: Math.round(deliveryCost * 100) / 100,
      materialLossRate: Math.round(lossRate * 100) / 100,
      grossMargin: Math.round(grossMargin * 100) / 100,
      salesAmount: Math.round(data.salesAmount * 100) / 100,
      costAmount: Math.round(data.costAmount * 100) / 100
    });

    totalDeliveryCost += deliveryCost;
    totalLossRate += lossRate;
    totalGrossMargin += grossMargin;
    validStores++;
  }

  await FinanceReportModel.create({
    reportNo: generateOrderNo('FR'),
    reportMonth: yearMonth,
    storeReports,
    overallDeliveryCost: Math.round(totalDeliveryCost * 100) / 100,
    overallLossRate: validStores > 0 ? Math.round((totalLossRate / validStores) * 100) / 100 : 0,
    overallGrossMargin: validStores > 0 ? Math.round((totalGrossMargin / validStores) * 100) / 100 : 0
  });
};

export default calculateDeliveryCost;
