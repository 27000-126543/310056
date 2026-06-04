import { Router } from 'express';
import { getStores, getStoreById, getDishes, getDishById, getMaterials, getSuppliers } from '../controllers/baseDataController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/stores', authMiddleware(), getStores);
router.get('/stores/:id', authMiddleware(), getStoreById);

router.get('/dishes', authMiddleware(), getDishes);
router.get('/dishes/:id', authMiddleware(), getDishById);

router.get('/materials', authMiddleware(), getMaterials);
router.get('/suppliers', authMiddleware(), getSuppliers);

export default router;
