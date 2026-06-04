import { Response } from 'express';
import dayjs from 'dayjs';
import { ProductionPlanModel, StoreOrderModel } from '../models/OrderProduction';
import { InventoryModel, ProductionRecordModel, PurchaseOrderModel } from '../models/Inventory';
import { DishModel } from '../models/Dish';
import { MaterialModel } from '../models/Material';
import { generateOrderNo, generateBatchNo, calculateExpiryStatus } from '../utils/generator';
import { AuthRequest } from '../middleware/auth';
import { notifyProductionCompleted, notifyQualityInspection } from '../services/notification';

export const generateProductionPlan = async (req: AuthRequest, res: Response) => {
  try {
    const { planDate } = req.body;
    const planDay = dayjs(planDate || new Date()).startOf('day').toDate();
    const nextDay = dayjs(planDay).add(1, 'day').toDate();

    const confirmedOrders = await StoreOrderModel.find({
      status: 'confirmed',
      deliveryDate: {
        $gte: planDay,
        $lt: nextDay
      }
    });

    const dishRequirements = new Map<string, number>();
    for (const order of confirmedOrders) {
      for (const item of order.items) {
        const current = dishRequirements.get(item.dishId.toString()) || 0;
        dishRequirements.set(item.dishId.toString(), current + item.quantity);
      }
    }

    const items = [];
    for (const [dishId, quantity] of dishRequirements) {
      items.push({
        dishId,
        plannedQuantity: quantity,
        status: 'pending'
      });
    }

    const existingPlan = await ProductionPlanModel.findOne({
      planDate: planDay
    });

    let productionPlan;
    if (existingPlan) {
      existingPlan.items = items;
      existingPlan.status = items.length > 0 ? 'in_progress' : 'pending';
      productionPlan = await existingPlan.save();
    } else {
      productionPlan = await ProductionPlanModel.create({
        planNo: generateOrderNo('PP'),
        planDate: planDay,
        items,
        status: items.length > 0 ? 'in_progress' : 'pending'
      });
    }

    res.status(201).json(productionPlan);
  } catch (error) {
    res.status(500).json({ message: '生成生产计划失败', error });
  }
};

export const getProductionPlans = async (req: AuthRequest, res: Response) => {
  try {
    const { status, startDate, endDate } = req.query;
    const filter: any = {};

    if (status) filter.status = status;
    if (startDate && endDate) {
      filter.planDate = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string)
      };
    }

    const plans = await ProductionPlanModel.find(filter)
      .populate('items.dishId', 'name code unit')
      .sort({ planDate: -1 });

    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: '获取生产计划列表失败', error });
  }
};

export const calculateMaterialRequirements = async (req: AuthRequest, res: Response) => {
  try {
    const plan = await ProductionPlanModel.findById(req.params.id)
      .populate('items.dishId');

    if (!plan) {
      return res.status(404).json({ message: '生产计划不存在' });
    }

    const materialRequirements = new Map<string, { quantity: number; materialId: string }>();

    for (const item of plan.items) {
      const dish = item.dishId as any;
      if (dish && dish.recipe) {
        for (const recipeItem of dish.recipe) {
          const key = recipeItem.materialId.toString();
          const current = materialRequirements.get(key) || { quantity: 0, materialId: recipeItem.materialId };
          current.quantity += recipeItem.quantity * item.plannedQuantity;
          materialRequirements.set(key, current);
        }
      }
    }

    const requirements = [];
    for (const [, value] of materialRequirements) {
      const material = await MaterialModel.findById(value.materialId)
        .populate('supplierId', 'name');
      
      if (material) {
        requirements.push({
          materialId: material._id,
          materialName: material.name,
          brand: material.brand,
          specification: material.specification,
          unit: material.unit,
          requiredQuantity: Math.ceil(value.quantity),
          unitPrice: material.unitPrice,
          supplierId: material.supplierId,
          supplierName: (material.supplierId as any)?.name
        });
      }
    }

    res.json(requirements);
  } catch (error) {
    res.status(500).json({ message: '计算原材料需求失败', error });
  }
};

export const createPurchaseOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { supplierId, items } = req.body;

    let totalAmount = 0;
    const orderItems = items.map((item: any) => {
      totalAmount += item.unitPrice * item.quantity;
      return {
        materialId: item.materialId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        qualityStatus: 'pending'
      };
    });

    const purchaseOrder = await PurchaseOrderModel.create({
      orderNo: generateOrderNo('PO'),
      supplierId,
      items: orderItems,
      totalAmount,
      status: 'sent'
    });

    const material = await MaterialModel.findById(items[0]?.materialId);
    if (material) {
      await notifyQualityInspection(purchaseOrder._id.toString(), material.name);
    }

    res.status(201).json(purchaseOrder);
  } catch (error) {
    res.status(500).json({ message: '创建采购订单失败', error });
  }
};

export const confirmPurchaseOrder = async (req: AuthRequest, res: Response) => {
  try {
    const order = await PurchaseOrderModel.findByIdAndUpdate(
      req.params.id,
      { status: 'confirmed' },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: '采购订单不存在' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '确认采购订单失败', error });
  }
};

export const getPurchaseOrders = async (req: AuthRequest, res: Response) => {
  try {
    const { status, supplierId } = req.query;
    const filter: any = {};

    if (status) filter.status = status;
    if (supplierId) filter.supplierId = supplierId;

    const orders = await PurchaseOrderModel.find(filter)
      .populate('supplierId', 'name')
      .populate('items.materialId', 'name brand specification unit')
      .populate('items.inspectorId', 'name')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: '获取采购订单列表失败', error });
  }
};

export const qualityInspection = async (req: AuthRequest, res: Response) => {
  try {
    const { itemIndex, batchNo, qualityStatus, productionDate, expiryDate, quantity } = req.body;
    const inspectorId = req.user!._id;

    const purchaseOrder = await PurchaseOrderModel.findById(req.params.id);
    if (!purchaseOrder) {
      return res.status(404).json({ message: '采购订单不存在' });
    }

    const item = purchaseOrder.items[itemIndex];
    if (!item) {
      return res.status(400).json({ message: '订单项不存在' });
    }

    item.batchNo = batchNo || generateBatchNo('MAT');
    item.qualityStatus = qualityStatus;
    item.arriveDate = new Date();
    item.inspectorId = inspectorId as any;

    if (qualityStatus === 'qualified') {
      const material = await MaterialModel.findById(item.materialId);
      const expiryStatus = calculateExpiryStatus(new Date(expiryDate));

      await InventoryModel.create({
        type: 'material',
        itemId: item.materialId,
        batchNo: item.batchNo,
        quantity: quantity || item.quantity,
        unit: material?.unit || 'kg',
        productionDate: new Date(productionDate),
        expiryDate: new Date(expiryDate),
        location: '中央厨房-原材料仓',
        status: expiryStatus
      });
    }

    const allInspected = purchaseOrder.items.every(i => i.qualityStatus);
    const allQualified = purchaseOrder.items.every(i => i.qualityStatus === 'qualified');
    
    if (allInspected) {
      purchaseOrder.status = allQualified ? 'arrived' : 'partial_arrived';
    }

    await purchaseOrder.save();
    res.json(purchaseOrder);
  } catch (error) {
    res.status(500).json({ message: '质检处理失败', error });
  }
};

export const pickMaterials = async (req: AuthRequest, res: Response) => {
  try {
    const { planId, dishId, materialBatches, quantity } = req.body;
    const operatorId = req.user!._id;

    for (const mb of materialBatches) {
      const inventory = await InventoryModel.findOne({
        type: 'material',
        batchNo: mb.batchNo
      });

      if (!inventory || inventory.quantity < mb.quantity) {
        return res.status(400).json({ message: `原材料批次 ${mb.batchNo} 库存不足` });
      }

      inventory.quantity -= mb.quantity;
      await inventory.save();
    }

    const productionRecord = await ProductionRecordModel.create({
      productionPlanId: planId,
      dishId,
      operatorId,
      batchNo: generateBatchNo('PRD'),
      materialBatches,
      produceQuantity: quantity,
      startTime: new Date(),
      status: 'producing'
    });

    const plan = await ProductionPlanModel.findById(planId);
    if (plan) {
      const item = plan.items.find(i => i.dishId.toString() === dishId);
      if (item) {
        item.status = 'producing';
        item.startBatchNo = productionRecord.batchNo;
        await plan.save();
      }
    }

    res.status(201).json(productionRecord);
  } catch (error) {
    res.status(500).json({ message: '领料失败', error });
  }
};

export const finishProduction = async (req: AuthRequest, res: Response) => {
  try {
    const { recordId, actualQuantity, expiryDate } = req.body;

    const productionRecord = await ProductionRecordModel.findById(recordId);
    if (!productionRecord) {
      return res.status(404).json({ message: '生产记录不存在' });
    }

    productionRecord.endTime = new Date();
    productionRecord.status = 'completed';
    await productionRecord.save();

    const dish = await DishModel.findById(productionRecord.dishId);
    const expiryStatus = calculateExpiryStatus(new Date(expiryDate));

    await InventoryModel.create({
      type: 'product',
      itemId: productionRecord.dishId,
      batchNo: productionRecord.batchNo,
      quantity: actualQuantity || productionRecord.produceQuantity,
      unit: dish?.unit || '份',
      productionDate: productionRecord.startTime,
      expiryDate: new Date(expiryDate),
      location: '中央厨房-成品仓',
      status: expiryStatus
    });

    const plan = await ProductionPlanModel.findById(productionRecord.productionPlanId);
    if (plan) {
      const item = plan.items.find(i => i.dishId.toString() === productionRecord.dishId.toString());
      if (item) {
        item.status = 'completed';
        item.actualQuantity = actualQuantity || productionRecord.produceQuantity;
        item.finishBatchNo = productionRecord.batchNo;
      }

      const allCompleted = plan.items.every(i => i.status === 'completed');
      if (allCompleted) {
        plan.status = 'completed';
      }

      await plan.save();
      await notifyProductionCompleted(plan._id.toString(), dish?.name || '未知菜品');
    }

    res.json(productionRecord);
  } catch (error) {
    res.status(500).json({ message: '生产完成处理失败', error });
  }
};

export const getInventory = async (req: AuthRequest, res: Response) => {
  try {
    const { type, status, itemId } = req.query;
    const filter: any = {};

    if (type) filter.type = type;
    if (status) filter.status = status;
    if (itemId) filter.itemId = itemId;

    const inventory = await InventoryModel.find(filter)
      .sort({ expiryDate: 1 });

    const result = [];
    for (const item of inventory) {
      let itemInfo = null;
      if (item.type === 'material') {
        itemInfo = await MaterialModel.findById(item.itemId, 'name code brand specification');
      } else if (item.type === 'product') {
        itemInfo = await DishModel.findById(item.itemId, 'name code category');
      }

      result.push({
        ...item.toObject(),
        itemInfo
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: '获取库存列表失败', error });
  }
};

export const getProductionRecords = async (req: AuthRequest, res: Response) => {
  try {
    const { planId, status } = req.query;
    const filter: any = {};

    if (planId) filter.productionPlanId = planId;
    if (status) filter.status = status;

    const records = await ProductionRecordModel.find(filter)
      .populate('dishId', 'name code')
      .populate('operatorId', 'name')
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: '获取生产记录失败', error });
  }
};
