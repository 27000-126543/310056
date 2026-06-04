import { Response } from 'express';
import { FinanceReportModel, NotificationModel } from '../models/DeliveryFinance';
import { AuthRequest } from '../middleware/auth';
import { generateMonthlyFinanceReport } from '../services/financeReport';
import { notifyFinanceReportGenerated } from '../services/notification';

export const generateMonthlyReport = async (req: AuthRequest, res: Response) => {
  try {
    const { reportMonth } = req.body;
    
    await generateMonthlyFinanceReport(reportMonth);

    const report = await FinanceReportModel.findOne({ reportMonth })
      .populate('storeReports.storeId', 'name code');

    if (report) {
      await notifyFinanceReportGenerated(report._id.toString(), reportMonth);
    }

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: '生成月度报表失败', error });
  }
};

export const getFinanceReports = async (req: AuthRequest, res: Response) => {
  try {
    const { reportMonth, startMonth, endMonth } = req.query;
    const filter: any = {};

    if (reportMonth) filter.reportMonth = reportMonth;
    if (startMonth && endMonth) {
      filter.reportMonth = {
        $gte: startMonth,
        $lte: endMonth
      };
    }

    const reports = await FinanceReportModel.find(filter)
      .populate('storeReports.storeId', 'name code')
      .sort({ reportMonth: -1 });

    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: '获取财务报表列表失败', error });
  }
};

export const getFinanceReportById = async (req: AuthRequest, res: Response) => {
  try {
    const report = await FinanceReportModel.findById(req.params.id)
      .populate('storeReports.storeId', 'name code address');

    if (!report) {
      return res.status(404).json({ message: '财务报表不存在' });
    }

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: '获取财务报表详情失败', error });
  }
};

export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const { isRead, type, limit = 20 } = req.query;
    const filter: any = {
      $or: [
        { recipientId: req.user!._id },
        { recipientRole: req.user!.role }
      ]
    };

    if (isRead !== undefined) filter.isRead = isRead === 'true';
    if (type) filter.type = type;

    const notifications = await NotificationModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: '获取通知列表失败', error });
  }
};

export const markNotificationRead = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    
    const notification = await NotificationModel.findByIdAndUpdate(
      id,
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: '通知不存在' });
    }

    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: '标记已读失败', error });
  }
};

export const markAllNotificationsRead = async (req: AuthRequest, res: Response) => {
  try {
    await NotificationModel.updateMany(
      {
        $or: [
          { recipientId: req.user!._id },
          { recipientRole: req.user!.role }
        ],
        isRead: false
      },
      { isRead: true }
    );

    res.json({ message: '全部标记已读' });
  } catch (error) {
    res.status(500).json({ message: '标记全部已读失败', error });
  }
};

export const getUnreadCount = async (req: AuthRequest, res: Response) => {
  try {
    const count = await NotificationModel.countDocuments({
      $or: [
        { recipientId: req.user!._id },
        { recipientRole: req.user!.role }
      ],
      isRead: false
    });

    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: '获取未读数量失败', error });
  }
};
