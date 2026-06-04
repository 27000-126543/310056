import { Response } from 'express';
import dayjs from 'dayjs';
import { DeliveryRouteModel, DeliveryTaskModel } from '../models/DeliveryFinance';
import { StoreOrderModel } from '../models/OrderProduction';
import { InventoryModel } from '../models/Inventory';
import { DishModel } from '../models/Dish';
import { StoreModel } from '../models/Store';
import { UserModel } from '../models/User';
import { generateOrderNo } from '../utils/generator';
import { AuthRequest } from '../middleware/auth';
import { optimizeDeliveryRoutes } from '../services/routeOptimization';
import { notifyDeliveryDeparted } from '../services/notification';

export const generateDeliveryRoutes = async (req: AuthRequest, res: Response) => {
  try {
    const { deliveryDate, trafficCondition } = req.body;
    const targetDate = deliveryDate ? new Date(deliveryDate) : new Date();
    const startOfDay = dayjs(targetDate).startOf('day').toDate();
    const endOfDay = dayjs(targetDate).endOf('day').toDate();
    
    await DeliveryRouteModel.deleteMany({
      status: 'planned',
      deliveryDate: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    });

    await optimizeDeliveryRoutes(targetDate, trafficCondition || 'normal');

    const routes = await DeliveryRouteModel.find({
      status: 'planned',
      deliveryDate: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    })
      .populate('stores.storeId', 'name code address phone longitude latitude')
      .populate({
        path: 'stores.orderIds',
        select: 'orderNo totalAmount items deliveryDate status',
        populate: {
          path: 'items.dishId',
          select: 'name code unit'
        }
      });

    res.json(routes);
  } catch (error) {
    console.error('生成配送路线失败:', error);
    res.status(500).json({ message: '生成配送路线失败', error: (error as Error).message });
  }
};

export const getDeliveryRoutes = async (req: AuthRequest, res: Response) => {
  try {
    const { status, startDate, endDate } = req.query;
    const filter: any = {};

    if (status) filter.status = status;
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string)
      };
    }

    const routes = await DeliveryRouteModel.find(filter)
      .populate('driverId', 'name phone')
      .populate('stores.storeId', 'name code address')
      .populate('stores.orderIds', 'orderNo')
      .sort({ createdAt: -1 });

    res.json(routes);
  } catch (error) {
    res.status(500).json({ message: '获取配送路线列表失败', error });
  }
};

export const getDeliveryRouteById = async (req: AuthRequest, res: Response) => {
  try {
    const route = await DeliveryRouteModel.findById(req.params.id)
      .populate('driverId', 'name phone')
      .populate('stores.storeId', 'name code address phone')
      .populate('stores.orderIds', 'orderNo totalAmount items');

    if (!route) {
      return res.status(404).json({ message: '配送路线不存在' });
    }

    res.json(route);
  } catch (error) {
    res.status(500).json({ message: '获取配送路线详情失败', error });
  }
};

export const assignDriver = async (req: AuthRequest, res: Response) => {
  try {
    const { driverId, vehicleNo } = req.body;

    const route = await DeliveryRouteModel.findByIdAndUpdate(
      req.params.id,
      { driverId, vehicleNo, status: 'loading' },
      { new: true }
    );

    if (!route) {
      return res.status(404).json({ message: '配送路线不存在' });
    }

    for (const store of route.stores) {
      for (const orderId of store.orderIds) {
        const order = await StoreOrderModel.findById(orderId);
        if (order) {
          const tasks = [];
          for (const item of order.items) {
            const inventory = await InventoryModel.findOne({
              type: 'product',
              itemId: item.dishId,
              status: { $in: ['normal', 'expiring'] },
              quantity: { $gte: item.quantity }
            }).sort({ expiryDate: 1 });

            if (inventory) {
              tasks.push({
                dishId: item.dishId,
                quantity: item.quantity,
                batchNo: inventory.batchNo
              });
            }
          }

          await DeliveryTaskModel.create({
            taskNo: generateOrderNo('DT'),
            routeId: route._id,
            storeOrderId: order._id,
            storeId: order.storeId,
            items: tasks,
            status: 'pending'
          });
        }
      }
    }

    res.json(route);
  } catch (error) {
    res.status(500).json({ message: '分配司机失败', error });
  }
};

export const getDeliveryTasks = async (req: AuthRequest, res: Response) => {
  try {
    const { routeId, storeId, status } = req.query;
    const filter: any = {};

    if (req.user?.role === 'store_manager' && req.user.storeId) {
      filter.storeId = req.user.storeId;
    } else if (storeId) {
      filter.storeId = storeId;
    }

    if (routeId) filter.routeId = routeId;
    if (status) filter.status = status;

    const tasks = await DeliveryTaskModel.find(filter)
      .populate('routeId', 'routeNo driverId vehicleNo')
      .populate('storeOrderId', 'orderNo deliveryDate')
      .populate('storeId', 'name code address')
      .populate('items.dishId', 'name code unit')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: '获取配送任务列表失败', error });
  }
};

export const confirmLoading = async (req: AuthRequest, res: Response) => {
  try {
    const { taskIds } = req.body;

    for (const taskId of taskIds) {
      const task = await DeliveryTaskModel.findById(taskId);
      if (task && task.status === 'pending') {
        for (const item of task.items) {
          const inventory = await InventoryModel.findOne({
            batchNo: item.batchNo
          });
          if (inventory) {
            inventory.quantity -= item.quantity;
            await inventory.save();
          }
        }

        task.status = 'loaded';
        task.loadedAt = new Date();
        await task.save();
      }
    }

    const route = await DeliveryRouteModel.findById(req.params.id);
    if (route) {
      route.status = 'in_transit';
      route.departureTime = new Date();
      await route.save();

      for (const store of route.stores) {
        const storeInfo = await StoreModel.findById(store.storeId);
        if (storeInfo) {
          await notifyDeliveryDeparted(route._id.toString(), storeInfo.name);
        }
      }
    }

    res.json({ message: '装车确认成功' });
  } catch (error) {
    res.status(500).json({ message: '装车确认失败', error });
  }
};

export const confirmDelivery = async (req: AuthRequest, res: Response) => {
  try {
    const task = await DeliveryTaskModel.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: '配送任务不存在' });
    }

    task.status = 'delivered';
    task.deliveredAt = new Date();
    await task.save();

    const order = await StoreOrderModel.findById(task.storeOrderId);
    if (order) {
      const dishIds = task.items.map(item => item.dishId);
      const dishes = await DishModel.find({ _id: { $in: dishIds } });

      for (const item of task.items) {
        const dish = dishes.find(d => d._id.toString() === item.dishId.toString());
        const expiryDate = dayjs().add(dish?.shelfLife || 3, 'day').toDate();

        await InventoryModel.create({
          type: 'product',
          itemId: item.dishId,
          batchNo: `${task.storeId}_${item.batchNo}`,
          quantity: item.quantity,
          unit: dish?.unit || '份',
          productionDate: new Date(),
          expiryDate,
          location: `门店-${task.storeId}`,
          status: 'normal'
        });
      }

      const route = await DeliveryRouteModel.findById(task.routeId);
      if (route) {
        const remainingTasks = await DeliveryTaskModel.find({
          routeId: route._id,
          status: { $ne: 'delivered' }
        });

        if (remainingTasks.length === 0) {
          route.status = 'completed';
          route.arrivalTime = new Date();
          await route.save();
        }
      }

      const allTasks = await DeliveryTaskModel.find({ storeOrderId: order._id });
      const allDelivered = allTasks.every(t => t.status === 'delivered');
      if (allDelivered) {
        order.status = 'delivered';
        await order.save();
      }
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: '收货确认失败', error });
  }
};

export const getDrivers = async (req: AuthRequest, res: Response) => {
  try {
    const drivers = await UserModel.find({ role: 'logistics' }).select('name phone');
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: '获取司机列表失败', error });
  }
};
