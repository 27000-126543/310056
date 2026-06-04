import mongoose, { Schema, Document } from 'mongoose';
import { PurchaseOrder, Inventory, ProductionRecord } from '../types';

export interface PurchaseOrderDocument extends PurchaseOrder, Document {}

const PurchaseOrderSchema: Schema = new Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    items: [
      {
        materialId: { type: Schema.Types.ObjectId, ref: 'Material', required: true },
        quantity: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        batchNo: String,
        arriveDate: Date,
        qualityStatus: { type: String, enum: ['pending', 'qualified', 'unqualified'] },
        inspectorId: { type: Schema.Types.ObjectId, ref: 'User' }
      }
    ],
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'sent', 'confirmed', 'partial_arrived', 'arrived', 'completed', 'cancelled'],
      default: 'draft'
    }
  },
  { timestamps: true }
);

export const PurchaseOrderModel = mongoose.model<PurchaseOrderDocument>('PurchaseOrder', PurchaseOrderSchema);

export interface InventoryDocument extends Inventory, Document {}

const InventorySchema: Schema = new Schema(
  {
    type: { type: String, required: true, enum: ['material', 'semi_product', 'product'] },
    itemId: { type: Schema.Types.ObjectId, required: true },
    batchNo: { type: String, required: true, unique: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    productionDate: Date,
    expiryDate: { type: Date, required: true },
    location: { type: String, required: true },
    status: { type: String, required: true, enum: ['normal', 'expiring', 'expired'], default: 'normal' }
  },
  { timestamps: true }
);

export const InventoryModel = mongoose.model<InventoryDocument>('Inventory', InventorySchema);

export interface ProductionRecordDocument extends ProductionRecord, Document {}

const ProductionRecordSchema: Schema = new Schema(
  {
    productionPlanId: { type: Schema.Types.ObjectId, ref: 'ProductionPlan', required: true },
    dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
    operatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    batchNo: { type: String, required: true, unique: true },
    materialBatches: [
      {
        materialId: { type: Schema.Types.ObjectId, ref: 'Material', required: true },
        batchNo: { type: String, required: true },
        quantity: { type: Number, required: true }
      }
    ],
    produceQuantity: { type: Number, required: true },
    startTime: { type: Date, required: true },
    endTime: Date,
    status: { type: String, required: true, enum: ['picking', 'producing', 'completed'], default: 'picking' }
  },
  { timestamps: true }
);

export const ProductionRecordModel = mongoose.model<ProductionRecordDocument>('ProductionRecord', ProductionRecordSchema);
