import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { UserRole } from '../types';

export interface AuthRequest extends Request {
  user?: {
    _id: string;
    username: string;
    role: UserRole;
    storeId?: string;
  };
}

export const authMiddleware = (roles?: UserRole[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ message: '未提供认证令牌' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      const user = await UserModel.findById(decoded.userId).select('-password');

      if (!user) {
        return res.status(401).json({ message: '用户不存在' });
      }

      if (roles && !roles.includes(user.role)) {
        return res.status(403).json({ message: '权限不足' });
      }

      req.user = {
        _id: user._id.toString(),
        username: user.username,
        role: user.role,
        storeId: user.storeId?.toString()
      };

      next();
    } catch (error) {
      return res.status(401).json({ message: '认证失败' });
    }
  };
};

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
};
