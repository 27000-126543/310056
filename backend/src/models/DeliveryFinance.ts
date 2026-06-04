import mongoose, { Schema, Document } from 'mongoose';
import { DeliveryRoute, DeliveryTask, ReturnRequest, FinanceReport, Notification } from '../types';

export interface DeliveryRouteDocument extends DeliveryRoute, Document {}

const DeliveryRouteSchema: Schema = new Schema(
  {
    routeNo: { type: String, required: true, unique: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'User' },
    vehicleNo: String,
    deliveryDate: { type: Date, required: true },
    departureTime: Date,
    arrivalTime: Date,
    stores: [
      {
        storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
        sequence: { type: Number, required: true },
        distance: { type: Number, required: true },
        estimatedTime: { type: Number, required: true },
        orderIds: [{ type: Schema.Types.ObjectId, ref: 'StoreOrder' }]
      }
    ],
    totalDistance: { type: Number, required: true },
    totalEstimatedTime: { type: Number, required: true },
    status: { type: String, required: true, enum: ['planned', 'loading', 'in_transit', 'completed'], default: 'planned' }
  },
  { timestamps: true }
);

export const DeliveryRouteModel = mongoose.model<DeliveryRouteDocument>('DeliveryRoute', DeliveryRouteSchema);

export interface DeliveryTaskDocument extends DeliveryTask, Document {}

const DeliveryTaskSchema: Schema = new Schema(
  {
    taskNo: { type: String, required: true, unique: true },
    routeId: { type: Schema.Types.ObjectId, ref: 'DeliveryRoute', required: true },
    storeOrderId: { type: Schema.Types.ObjectId, ref: 'StoreOrder', required: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    items: [
      {
        dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
        quantity: { type: Number, required: true },
        batchNo: { type: String, required: true }
      }
    ],
    status: { type: String, required: true, enum: ['pending', 'loaded', 'delivered', 'returned'], default: 'pending' },
    loadedAt: Date,
    deliveredAt: Date
  },
  { timestamps: true }
);

export const DeliveryTaskModel = mongoose.model<DeliveryTaskDocument>('DeliveryTask', DeliveryTaskSchema);

export interface ReturnRequestDocument extends ReturnRequest, Document {}

const ReturnRequestSchema: Schema = new Schema(
  {
    requestNo: { type: String, required: true, unique: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    storeOrderId: { type: Schema.Types.ObjectId, ref: 'StoreOrder', required: true },
    items: [
      {
        dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
        batchNo: { type: String, required: true },
        quantity: { type: Number, required: true },
        reason: { type: String, required: true },
        photos: [String]
      }
    ],
    totalQuantity: { type: Number, required: true },
    autoDecision: { type: String, required: true, enum: ['accepted', 'rejected'] },
    autoDecisionReason: { type: String, required: true },
    expiryRatio: { type: Number, required: true },
    lossType: { type: String, required: true },
    status: { type: String, required: true, enum: ['pending', 'accepted', 'rejected', 'resolved'], default: 'pending' },
    resolution: { type: String, enum: ['redelivery', 'scrap'] }
  },
  { timestamps: true }
);

export const ReturnRequestModel = mongoose.model<ReturnRequestDocument>('ReturnRequest', ReturnRequestSchema);

export interface FinanceReportDocument extends FinanceReport, Document {}

const FinanceReportSchema: Schema = new Schema(
  {
    reportNo: { type: String, required: true, unique: true },
    reportMonth: { type: String, required: true },
    storeReports: [
      {
        storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
        deliveryCost: { type: Number, required: true },
        materialLossRate: { type: Number, required: true },
        grossMargin: { type: Number, required: true },
        salesAmount: { type: Number, required: true },
        costAmount: { type: Number, required: true }
      }
    ],
    overallDeliveryCost: { type: Number, required: true },
    overallLossRate: { type: Number, required: true },
    overallGrossMargin: { type: Number, required: true }
  },
  { timestamps: true }
);

export const FinanceReportModel = mongoose.model<FinanceReportDocument>('FinanceReport', FinanceReportSchema);

export interface NotificationDocument extends Notification, Document {}

const NotificationSchema: Schema = new Schema(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User' },
    recipientRole: { type: String, required: true },
    type: { type: String, required: true, enum: ['order', 'quality', 'production', 'delivery', 'return', 'finance'] },
    title: { type: String, required: true },
    content: { type: String, required: true },
    relatedType: { type: String, required: true },
    relatedId: { type: String, required: true },
    attachmentUrl: String,
    isRead: { type: Boolean, required: true, default: false }
  },
  { timestamps: true }
);

export const NotificationModel = mongoose.model<NotificationDocument>('Notification', NotificationSchema);
