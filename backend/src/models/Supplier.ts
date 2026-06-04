import mongoose, { Schema, Document } from 'mongoose';
import { Supplier } from '../types';

export interface SupplierDocument extends Supplier, Document {}

const SupplierSchema: Schema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    contact: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    status: { type: String, required: true, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

export const SupplierModel = mongoose.model<SupplierDocument>('Supplier', SupplierSchema);
