import { Response } from 'express';
import { StoreModel } from '../models/Store';
import { DishModel } from '../models/Dish';
import { MaterialModel } from '../models/Material';
import { SupplierModel } from '../models/Supplier';
import { AuthRequest } from '../middleware/auth';

export const getStores = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const stores = await StoreModel.find(filter).populate('managerId', 'name phone');
    res.json(stores);
  } catch (error) {
    res.status(500).json({ message: '获取门店列表失败', error });
  }
};

export const getStoreById = async (req: AuthRequest, res: Response) => {
  try {
    const store = await StoreModel.findById(req.params.id).populate('managerId', 'name phone');
    if (!store) {
      return res.status(404).json({ message: '门店不存在' });
    }
    res.json(store);
  } catch (error) {
    res.status(500).json({ message: '获取门店信息失败', error });
  }
};

export const getDishes = async (req: AuthRequest, res: Response) => {
  try {
    const { status, category } = req.query;
    const filter: any = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    
    const dishes = await DishModel.find(filter).populate('recipe.materialId', 'name unit');
    res.json(dishes);
  } catch (error) {
    res.status(500).json({ message: '获取菜品列表失败', error });
  }
};

export const getDishById = async (req: AuthRequest, res: Response) => {
  try {
    const dish = await DishModel.findById(req.params.id).populate('recipe.materialId', 'name unit');
    if (!dish) {
      return res.status(404).json({ message: '菜品不存在' });
    }
    res.json(dish);
  } catch (error) {
    res.status(500).json({ message: '获取菜品信息失败', error });
  }
};

export const getMaterials = async (req: AuthRequest, res: Response) => {
  try {
    const { status, category, supplierId } = req.query;
    const filter: any = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (supplierId) filter.supplierId = supplierId;
    
    const materials = await MaterialModel.find(filter).populate('supplierId', 'name');
    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: '获取原材料列表失败', error });
  }
};

export const getSuppliers = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const suppliers = await SupplierModel.find(filter);
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ message: '获取供应商列表失败', error });
  }
};
