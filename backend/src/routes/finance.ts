import { Router } from 'express';
import {
  generateMonthlyReport,
  getFinanceReports,
  getFinanceReportById,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount
} from '../controllers/financeController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/reports/generate', authMiddleware(['finance']), generateMonthlyReport);
router.get('/reports', authMiddleware(), getFinanceReports);
router.get('/reports/:id', authMiddleware(), getFinanceReportById);

router.get('/notifications', authMiddleware(), getNotifications);
router.put('/notifications/:id/read', authMiddleware(), markNotificationRead);
router.post('/notifications/read-all', authMiddleware(), markAllNotificationsRead);
router.get('/notifications/unread-count', authMiddleware(), getUnreadCount);

export default router;
