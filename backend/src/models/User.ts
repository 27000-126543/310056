import mongoose, { Schema, Document } from 'mongoose';
import { User, UserRole } from '../types';

export interface UserDocument extends User, Document {}

const UserSchema: Schema = new Schema(
  {
    username: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    role: { type: String, required: true, enum: ['purchase', 'production', 'logistics', 'store_manager', 'finance'] as UserRole[] },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store' },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    avatar: String,
    password: { type: String, required: true }
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<UserDocument>('User', UserSchema);
