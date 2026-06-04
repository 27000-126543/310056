import { Response } from 'express';
import dayjs from 'dayjs';
import { StoreOrderModel, ProductionPlanModel, DemandForecastModel } from '../models/OrderProduction';
import { StoreModel } from '../models/Store';
import { DishModel } from '../models/Dish';
import { generateOrderNo } from '../utils/generator';
import { AuthRequest } from '../middleware/auth';
import { getForecastForStore } from '../services/demandForecast';
import { notifyOrderCreated } from '../services/notification';

export const getDemandForecast = async (req: AuthRequest, res: Response) => {
  try {
    const { storeId, date } = req.query;
    const forecastDate = date ? new Date(date as string) : dayjs().add(1, 'day').toDate();
    const effectiveStoreId = req.user?.role === 'store_manager' ? req.user.storeId : storeId;

    if (!effectiveStoreId) {
      return res.status(400).json({ message: '请指定门店' });
    }

    const forecasts = await getForecastForStore(effectiveStoreId, forecastDate);
    res.json(forecasts);
  } catch (error) {
    res.status(500).json({ message: '获取需求预测失败', error });
  }
};

export const generateForecast = async (req: AuthRequest, res: Response) => {
  try {
    const { forecastDate, weather, temperature, promotions } = req.body;
    
    await DemandForecastModel.deleteMany({ forecastDate: new Date(forecastDate) });
    
    const result = await getForecastForStore(
      req.params.storeId,
      new Date(forecastDate)
    );

    if (result.length === 0) {
      const { generateDemandForecast } = await import('../services/demandForecast');
      await generateDemandForecast(
        new Date(forecastDate),
        { condition: weather || '晴', temperature: temperature || 25 },
        promotions || []
      );
    }

    const forecasts = await getForecastForStore(req.params.storeId, new Date(forecastDate));
    res.json(forecasts);
  } catch (error) {
    res.status(500).json({ message: '生成需求预测失败', error });
  }
};

export const createStoreOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { items, deliveryDate, remark } = req.body;
    const storeId = req.user?.role === 'store_manager' ? req.user.storeId : req.body.storeId;

    if (!storeId) {
      return res.status(400).json({ message: '请指定门店' });
    }

    const dishIds = items.map((item: any) => item.dishId);
    const dishes = await DishModel.find({ _id: { $in: dishIds } });

    let totalAmount = 0;
    const orderItems = items.map((item: any) => {
      const dish = dishes.find(d => d._id.toString() === item.dishId);
      const price = dish?.price || 0;
      totalAmount += price * item.quantity;
      return {
        dishId: item.dishId,
        quantity: item.quantity,
        price
      };
    });

    const order = await StoreOrderModel.create({
      orderNo: generateOrderNo('SO'),
      storeId,
      orderDate: new Date(),
      deliveryDate: new Date(deliveryDate),
      items: orderItems,
      totalAmount,
      status: 'confirmed',
      remark
    });

    const store = await StoreModel.findById(storeId);
    await notifyOrderCreated(order._id.toString(), store?.name || '未知门店');

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: '创建订单失败', error });
  }
};

export const getStoreOrders = async (req: AuthRequest, res: Response) => {
  try {
    const { storeId, status, startDate, endDate } = req.query;
    const filter: any = {};

    if (req.user?.role === 'store_manager') {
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

    const orders = await StoreOrderModel.find(filter)
      .populate('storeId', 'name code')
      .populate('items.dishId', 'name code unit')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: '获取订单列表失败', error });
  }
};

export const getStoreOrderById = async (req: AuthRequest, res: Response) => {
  try {
    const order = await StoreOrderModel.findById(req.params.id)
      .populate('storeId', 'name code address phone')
      .populate('items.dishId', 'name code unit');

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '获取订单详情失败', error });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const order = await StoreOrderModel.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '更新订单状态失败', error });
  }
};
