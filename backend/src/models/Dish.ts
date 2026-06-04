import mongoose, { Schema, Document } from 'mongoose';
import { Dish } from '../types';

export interface DishDocument extends Dish, Document {}

const DishSchema: Schema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    unit: { type: String, required: true },
    price: { type: Number, required: true },
    cost: { type: Number, required: true },
    productionTime: { type: Number, required: true },
    shelfLife: { type: Number, required: true },
    recipe: [
      {
        materialId: { type: Schema.Types.ObjectId, ref: 'Material', required: true },
        quantity: { type: Number, required: true }
      }
    ],
    status: { type: String, required: true, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

export const DishModel = mongoose.model<DishDocument>('Dish', DishSchema);
