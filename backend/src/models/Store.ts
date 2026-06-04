import mongoose, { Schema, Document } from 'mongoose';
import { Store } from '../types';

export interface StoreDocument extends Store, Document {}

const StoreSchema: Schema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    address: { type: String, required: true },
    longitude: { type: Number, required: true },
    latitude: { type: Number, required: true },
    managerId: { type: Schema.Types.ObjectId, ref: 'User' },
    phone: { type: String, required: true },
    status: { type: String, required: true, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

export const StoreModel = mongoose.model<StoreDocument>('Store', StoreSchema);
