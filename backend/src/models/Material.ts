import mongoose, { Schema, Document } from 'mongoose';
import { Material } from '../types';

export interface MaterialDocument extends Material, Document {}

const MaterialSchema: Schema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    unit: { type: String, required: true },
    brand: { type: String, required: true },
    specification: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    shelfLife: { type: Number, required: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    status: { type: String, required: true, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

export const MaterialModel = mongoose.model<MaterialDocument>('Material', MaterialSchema);
