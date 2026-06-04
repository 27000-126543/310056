import { Router } from 'express';
import multer from 'multer';
import {
  generateDeliveryRoutes,
  getDeliveryRoutes,
  getDeliveryRouteById,
  assignDriver,
  getDeliveryTasks,
  confirmLoading,
  confirmDelivery,
  getDrivers
} from '../controllers/deliveryController';
import {
  createReturnRequest,
  getReturnRequests,
  getReturnRequestById,
  processReturn
} from '../controllers/returnController';
import { authMiddleware } from '../middleware/auth';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

const router = Router();

router.post('/routes/generate', authMiddleware(['logistics']), generateDeliveryRoutes);
router.get('/routes', authMiddleware(), getDeliveryRoutes);
router.get('/routes/:id', authMiddleware(), getDeliveryRouteById);
router.put('/routes/:id/assign-driver', authMiddleware(['logistics']), assignDriver);
router.post('/routes/:id/load', authMiddleware(['logistics']), confirmLoading);

router.get('/tasks', authMiddleware(), getDeliveryTasks);
router.post('/tasks/:id/deliver', authMiddleware(), confirmDelivery);

router.get('/drivers', authMiddleware(), getDrivers);

router.post('/returns', authMiddleware(['store_manager']), upload.array('photos', 10), createReturnRequest);
router.get('/returns', authMiddleware(), getReturnRequests);
router.get('/returns/:id', authMiddleware(), getReturnRequestById);
router.put('/returns/:id/process', authMiddleware(['logistics', 'production']), processReturn);

export default router;
