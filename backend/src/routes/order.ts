import { Router } from 'express';
import {
  getDemandForecast,
  generateForecast,
  createStoreOrder,
  getStoreOrders,
  getStoreOrderById,
  updateOrderStatus
} from '../controllers/orderController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/forecast', authMiddleware(), getDemandForecast);
router.post('/forecast/:storeId', authMiddleware(), generateForecast);

router.post('/orders', authMiddleware(['store_manager', 'production']), createStoreOrder);
router.get('/orders', authMiddleware(), getStoreOrders);
router.get('/orders/:id', authMiddleware(), getStoreOrderById);
router.put('/orders/:id/status', authMiddleware(), updateOrderStatus);

export default router;
