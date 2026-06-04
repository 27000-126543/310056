import mongoose, { Schema, Document } from 'mongoose';
import { SalesHistory, DemandForecast, StoreOrder, ProductionPlan } from '../types';

export interface SalesHistoryDocument extends SalesHistory, Document {}

const SalesHistorySchema: Schema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
    date: { type: Date, required: true },
    quantity: { type: Number, required: true },
    weather: { type: String, required: true },
    temperature: { type: Number, required: true },
    hasPromotion: { type: Boolean, required: true, default: false },
    promotionType: String
  },
  { timestamps: true }
);

export const SalesHistoryModel = mongoose.model<SalesHistoryDocument>('SalesHistory', SalesHistorySchema);

export interface DemandForecastDocument extends DemandForecast, Document {}

const DemandForecastSchema: Schema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
    forecastDate: { type: Date, required: true },
    forecastQuantity: { type: Number, required: true },
    historicalQuantity: { type: Number, required: true },
    weatherFactor: { type: Number, required: true, default: 1 },
    promotionFactor: { type: Number, required: true, default: 1 }
  },
  { timestamps: true }
);

export const DemandForecastModel = mongoose.model<DemandForecastDocument>('DemandForecast', DemandForecastSchema);

export interface StoreOrderDocument extends StoreOrder, Document {}

const StoreOrderSchema: Schema = new Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    orderDate: { type: Date, required: true },
    deliveryDate: { type: Date, required: true },
    items: [
      {
        dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true }
      }
    ],
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'confirmed', 'producing', 'shipped', 'delivered', 'completed', 'cancelled'],
      default: 'draft'
    },
    remark: String
  },
  { timestamps: true }
);

export const StoreOrderModel = mongoose.model<StoreOrderDocument>('StoreOrder', StoreOrderSchema);

export interface ProductionPlanDocument extends ProductionPlan, Document {}

const ProductionPlanSchema: Schema = new Schema(
  {
    planNo: { type: String, required: true, unique: true },
    planDate: { type: Date, required: true },
    items: [
      {
        dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
        plannedQuantity: { type: Number, required: true },
        actualQuantity: Number,
        startBatchNo: String,
        finishBatchNo: String,
        status: { type: String, required: true, enum: ['pending', 'producing', 'completed'], default: 'pending' }
      }
    ],
    status: { type: String, required: true, enum: ['pending', 'in_progress', 'completed'], default: 'pending' }
  },
  { timestamps: true }
);

export const ProductionPlanModel = mongoose.model<ProductionPlanDocument>('ProductionPlan', ProductionPlanSchema);
