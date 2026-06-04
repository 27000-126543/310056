import { Response } from 'express';
import dayjs from 'dayjs';
import { ReturnRequestModel } from '../models/DeliveryFinance';
import { StoreOrderModel } from '../models/OrderProduction';
import { InventoryModel } from '../models/Inventory';
import { generateOrderNo } from '../utils/generator';
import { AuthRequest } from '../middleware/auth';
import { processReturnRequest, determineResolution } from '../services/returnJudgement';
import { notifyReturnProcessed } from '../services/notification';

export const createReturnRequest = async (req: AuthRequest, res: Response) => {
  try {
    const { storeOrderId, items } = req.body;
    const storeId = req.user?.role === 'store_manager' ? req.user.storeId : req.body.storeId;

    if (!storeId) {
      return res.status(400).json({ message: '请指定门店' });
    }

    const photoUrls = (req.files as Express.Multer.File[])?.map(file => file.path) || [];

    const returnItems = items.map((item: any, index: number) => ({
      ...item,
      photos: photoUrls.slice(index * 3, (index + 1) * 3)
    }));

    const totalQuantity = returnItems.reduce((sum: number, item: any) => sum + item.quantity, 0);

    const returnRequest = await ReturnRequestModel.create({
      requestNo: generateOrderNo('RT'),
      storeId,
      storeOrderId,
      items: returnItems,
      totalQuantity,
      autoDecision: 'accepted',
      autoDecisionReason: '待系统自动判定',
      expiryRatio: 1,
      lossType: 'other',
      status: 'pending'
    });

    await processReturnRequest(returnRequest);

    res.status(201).json(returnRequest);
  } catch (error) {
    res.status(500).json({ message: '创建退货申请失败', error });
  }
};

export const getReturnRequests = async (req: AuthRequest, res: Response) => {
  try {
    const { status, storeId, startDate, endDate } = req.query;
    const filter: any = {};

    if (req.user?.role === 'store_manager' && req.user.storeId) {
      filter.storeId = req.user.storeId;
    } else if (storeId) {
      filter.storeId = storeId;
    }

    if (status) filter.status = status;
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string)
      };
    }

    const requests = await ReturnRequestModel.find(filter)
      .populate('storeId', 'name code')
      .populate('storeOrderId', 'orderNo deliveryDate')
      .populate('items.dishId', 'name code unit')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: '获取退货申请列表失败', error });
  }
};

export const getReturnRequestById = async (req: AuthRequest, res: Response) => {
  try {
    const request = await ReturnRequestModel.findById(req.params.id)
      .populate('storeId', 'name code address phone')
      .populate('storeOrderId', 'orderNo deliveryDate totalAmount')
      .populate('items.dishId', 'name code unit');

    if (!request) {
      return res.status(404).json({ message: '退货申请不存在' });
    }

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: '获取退货申请详情失败', error });
  }
};

export const processReturn = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    const returnRequest = await ReturnRequestModel.findById(id);
    if (!returnRequest) {
      return res.status(404).json({ message: '退货申请不存在' });
    }

    if (action === 'accept') {
      returnRequest.status = 'accepted';
      const resolution = determineResolution(returnRequest.lossType, returnRequest.expiryRatio);
      returnRequest.resolution = resolution;

      for (const item of returnRequest.items) {
        const inventory = await InventoryModel.findOne({
          type: 'product',
          batchNo: item.batchNo
        });

        if (inventory) {
          if (resolution === 'scrap') {
            inventory.quantity = Math.max(0, inventory.quantity - item.quantity);
            await inventory.save();
          }
        }
      }

      if (resolution === 'redelivery') {
        const order = await StoreOrderModel.findById(returnRequest.storeOrderId);
        if (order) {
          order.status = 'producing';
          await order.save();
        }
      }

      await notifyReturnProcessed(id, 'accepted');
    } else if (action === 'reject') {
      returnRequest.status = 'rejected';
      await notifyReturnProcessed(id, 'rejected');
    }

    returnRequest.status = returnRequest.status === 'accepted' || returnRequest.status === 'rejected' ? 'resolved' : returnRequest.status;
    await returnRequest.save();

    res.json(returnRequest);
  } catch (error) {
    res.status(500).json({ message: '处理退货申请失败', error });
  }
};
