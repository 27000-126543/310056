import { Router } from 'express';
import {
  generateProductionPlan,
  getProductionPlans,
  calculateMaterialRequirements,
  createPurchaseOrder,
  confirmPurchaseOrder,
  getPurchaseOrders,
  qualityInspection,
  pickMaterials,
  finishProduction,
  getInventory,
  getProductionRecords
} from '../controllers/productionController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/production-plans/generate', authMiddleware(['production']), generateProductionPlan);
router.get('/production-plans', authMiddleware(), getProductionPlans);
router.get('/production-plans/:id/materials', authMiddleware(['production', 'purchase']), calculateMaterialRequirements);

router.post('/purchase-orders', authMiddleware(['purchase']), createPurchaseOrder);
router.get('/purchase-orders', authMiddleware(), getPurchaseOrders);
router.put('/purchase-orders/:id/confirm', authMiddleware(['purchase']), confirmPurchaseOrder);
router.post('/purchase-orders/:id/quality', authMiddleware(['purchase']), qualityInspection);

router.post('/production/pick', authMiddleware(['production']), pickMaterials);
router.post('/production/finish', authMiddleware(['production']), finishProduction);
router.get('/production-records', authMiddleware(), getProductionRecords);

router.get('/inventory', authMiddleware(), getInventory);

export default router;
