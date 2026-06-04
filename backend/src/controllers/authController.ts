import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { UserRole } from '../types';

export const login = async (req: AuthRequest, res: Response) => {
  try {
    const { username, password } = req.body;
    
    const user = await UserModel.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        name: user.name,
        role: user.role,
        storeId: user.storeId,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (error) {
    res.status(500).json({ message: '登录失败', error });
  }
};

export const getCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    const user = await UserModel.findById(req.user!._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: '获取用户信息失败', error });
  }
};

export const getUsersByRole = async (req: AuthRequest, res: Response) => {
  try {
    const { role } = req.params;
    const users = await UserModel.find({ role: role as UserRole }).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: '获取用户列表失败', error });
  }
};

export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await UserModel.findById(req.user!._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const isValidPassword = await bcrypt.compare(oldPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ message: '原密码错误' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: '密码修改成功' });
  } catch (error) {
    res.status(500).json({ message: '修改密码失败', error });
  }
};
