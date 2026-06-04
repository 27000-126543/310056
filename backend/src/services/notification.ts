import { Server } from 'socket.io';
import { NotificationModel } from '../models/DeliveryFinance';
import { UserModel } from '../models/User';
import { UserRole } from '../types';
import { generateOrderNo } from '../utils/generator';

let io: Server;

export const initNotificationService = (socketIo: Server) => {
  io = socketIo;
};

interface NotificationData {
  recipientId?: string;
  recipientRole?: UserRole;
  type: 'order' | 'quality' | 'production' | 'delivery' | 'return' | 'finance';
  title: string;
  content: string;
  relatedType: string;
  relatedId: string;
  attachmentUrl?: string;
}

export const sendNotification = async (data: NotificationData): Promise<void> => {
  const notification = await NotificationModel.create({
    recipientId: data.recipientId,
    recipientRole: data.recipientRole,
    type: data.type,
    title: data.title,
    content: data.content,
    relatedType: data.relatedType,
    relatedId: data.relatedId,
    attachmentUrl: data.attachmentUrl,
    isRead: false
  });

  if (data.recipientId) {
    io.to(`user_${data.recipientId}`).emit('notification', {
      id: notification._id,
      type: data.type,
      title: data.title,
      content: data.content,
      relatedType: data.relatedType,
      relatedId: data.relatedId,
      createdAt: notification.createdAt
    });
  }

  if (data.recipientRole) {
    io.to(`role_${data.recipientRole}`).emit('notification', {
      id: notification._id,
      type: data.type,
      title: data.title,
      content: data.content,
      relatedType: data.relatedType,
      relatedId: data.relatedId,
      createdAt: notification.createdAt
    });
  }
};

export const notifyOrderCreated = async (orderId: string, storeName: string) => {
  await sendNotification({
    recipientRole: 'production',
    type: 'order',
    title: '新订单提醒',
    content: `门店「${storeName}」提交了新的采购订单，请及时处理生产计划`,
    relatedType: 'StoreOrder',
    relatedId: orderId
  });
};

export const notifyQualityInspection = async (purchaseOrderId: string, materialName: string) => {
  await sendNotification({
    recipientRole: 'purchase',
    type: 'quality',
    title: '质检任务提醒',
    content: `原材料「${materialName}」已到货，请及时安排质检`,
    relatedType: 'PurchaseOrder',
    relatedId: purchaseOrderId
  });
};

export const notifyProductionCompleted = async (planId: string, dishName: string) => {
  await sendNotification({
    recipientRole: 'logistics',
    type: 'production',
    title: '生产完成提醒',
    content: `菜品「${dishName}」已完成生产，可以安排配送`,
    relatedType: 'ProductionPlan',
    relatedId: planId
  });
};

export const notifyDeliveryDeparted = async (routeId: string, storeName: string) => {
  const storeManagers = await UserModel.find({ role: 'store_manager' });
  for (const manager of storeManagers) {
    await sendNotification({
      recipientId: manager._id.toString(),
      type: 'delivery',
      title: '配送出发提醒',
      content: `门店「${storeName}」的订单已配送出发，请准备收货`,
      relatedType: 'DeliveryRoute',
      relatedId: routeId
    });
  }
};

export const notifyReturnProcessed = async (returnRequestId: string, decision: string) => {
  await sendNotification({
    recipientRole: 'store_manager',
    type: 'return',
    title: '退货处理结果通知',
    content: `您的退货申请已处理，结果：${decision === 'accepted' ? '已接受' : '已拒绝'}`,
    relatedType: 'ReturnRequest',
    relatedId: returnRequestId
  });
};

export const notifyFinanceReportGenerated = async (reportId: string, reportMonth: string) => {
  await sendNotification({
    recipientRole: 'finance',
    type: 'finance',
    title: '月度财务报表生成提醒',
    content: `${reportMonth} 月度财务报表已生成，请查看`,
    relatedType: 'FinanceReport',
    relatedId: reportId
  });
};

export default {
  initNotificationService,
  sendNotification,
  notifyOrderCreated,
  notifyQualityInspection,
  notifyProductionCompleted,
  notifyDeliveryDeparted,
  notifyReturnProcessed,
  notifyFinanceReportGenerated
};
