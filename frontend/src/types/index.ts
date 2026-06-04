export type UserRole = 'purchase' | 'production' | 'logistics' | 'store_manager' | 'finance';

export interface User {
  _id: string;
  username: string;
  name: string;
  role: UserRole;
  storeId?: string;
  email: string;
  phone: string;
  avatar?: string;
}

export interface Store {
  _id: string;
  code: string;
  name: string;
  address: string;
  longitude: number;
  latitude: number;
  managerId?: string;
  phone: string;
  status: 'active' | 'inactive';
}

export interface Dish {
  _id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  cost: number;
  productionTime: number;
  shelfLife: number;
  recipe: { materialId: string; quantity: number }[];
  status: 'active' | 'inactive';
}

export interface Material {
  _id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  brand: string;
  specification: string;
  unitPrice: number;
  shelfLife: number;
  supplierId: string;
  status: 'active' | 'inactive';
}

export interface Supplier {
  _id: string;
  code: string;
  name: string;
  contact: string;
  phone: string;
  address: string;
  status: 'active' | 'inactive';
}

export interface DemandForecastItem {
  dishId: Dish;
  forecastQuantity: number;
  historicalQuantity: number;
  weatherFactor: number;
  promotionFactor: number;
}

export interface StoreOrderItem {
  dishId: Dish;
  quantity: number;
  price: number;
}

export interface StoreOrder {
  _id: string;
  orderNo: string;
  storeId: Store;
  orderDate: string;
  deliveryDate: string;
  items: StoreOrderItem[];
  totalAmount: number;
  status: 'draft' | 'confirmed' | 'producing' | 'shipped' | 'delivered' | 'completed' | 'cancelled';
  remark?: string;
  createdAt: string;
}

export interface ProductionPlanItem {
  dishId: Dish;
  plannedQuantity: number;
  actualQuantity?: number;
  status: 'pending' | 'producing' | 'completed';
}

export interface ProductionPlan {
  _id: string;
  planNo: string;
  planDate: string;
  items: ProductionPlanItem[];
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface PurchaseOrderItem {
  materialId: Material;
  quantity: number;
  unitPrice: number;
  batchNo?: string;
  arriveDate?: string;
  qualityStatus?: 'pending' | 'qualified' | 'unqualified';
  inspectorId?: User;
}

export interface PurchaseOrder {
  _id: string;
  orderNo: string;
  supplierId: Supplier;
  items: PurchaseOrderItem[];
  totalAmount: number;
  status: 'draft' | 'sent' | 'confirmed' | 'partial_arrived' | 'arrived' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface MaterialRequirement {
  materialId: string;
  materialName: string;
  brand: string;
  specification: string;
  unit: string;
  requiredQuantity: number;
  unitPrice: number;
  supplierId: string;
  supplierName: string;
}

export interface InventoryItem {
  _id: string;
  type: 'material' | 'semi_product' | 'product';
  itemId: string;
  itemInfo?: Dish | Material;
  batchNo: string;
  quantity: number;
  unit: string;
  productionDate?: string;
  expiryDate: string;
  location: string;
  status: 'normal' | 'expiring' | 'expired';
}

export interface ProductionRecord {
  _id: string;
  productionPlanId: string;
  dishId: Dish;
  operatorId: User;
  batchNo: string;
  produceQuantity: number;
  startTime: string;
  endTime?: string;
  status: 'picking' | 'producing' | 'completed';
}

export interface DeliveryRoute {
  _id: string;
  routeNo: string;
  driverId?: User;
  vehicleNo?: string;
  departureTime?: string;
  arrivalTime?: string;
  stores: {
    storeId: Store;
    sequence: number;
    distance: number;
    estimatedTime: number;
    orderIds: StoreOrder[];
  }[];
  totalDistance: number;
  totalEstimatedTime: number;
  status: 'planned' | 'loading' | 'in_transit' | 'completed';
  createdAt: string;
}

export interface DeliveryTask {
  _id: string;
  taskNo: string;
  routeId: DeliveryRoute;
  storeOrderId: StoreOrder;
  storeId: Store;
  items: {
    dishId: Dish;
    quantity: number;
    batchNo: string;
  }[];
  status: 'pending' | 'loaded' | 'delivered' | 'returned';
  loadedAt?: string;
  deliveredAt?: string;
}

export interface ReturnRequestItem {
  dishId: Dish;
  batchNo: string;
  quantity: number;
  reason: string;
  photos: string[];
}

export interface ReturnRequest {
  _id: string;
  requestNo: string;
  storeId: Store;
  storeOrderId: StoreOrder;
  items: ReturnRequestItem[];
  totalQuantity: number;
  autoDecision: 'accepted' | 'rejected';
  autoDecisionReason: string;
  expiryRatio: number;
  lossType: string;
  status: 'pending' | 'accepted' | 'rejected' | 'resolved';
  resolution?: 'redelivery' | 'scrap';
  createdAt: string;
}

export interface FinanceReport {
  _id: string;
  reportNo: string;
  reportMonth: string;
  storeReports: {
    storeId: Store;
    deliveryCost: number;
    materialLossRate: number;
    grossMargin: number;
    salesAmount: number;
    costAmount: number;
  }[];
  overallDeliveryCost: number;
  overallLossRate: number;
  overallGrossMargin: number;
  createdAt: string;
}

export interface Notification {
  _id: string;
  recipientId?: string;
  recipientRole: UserRole;
  type: 'order' | 'quality' | 'production' | 'delivery' | 'return' | 'finance';
  title: string;
  content: string;
  relatedType: string;
  relatedId: string;
  attachmentUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export const roleLabels: Record<UserRole, string> = {
  purchase: '总部采购',
  production: '中央厨房生产',
  logistics: '物流配送',
  store_manager: '门店店长',
  finance: '财务'
};

export const orderStatusLabels: Record<StoreOrder['status'], string> = {
  draft: '草稿',
  confirmed: '已确认',
  producing: '生产中',
  shipped: '已发货',
  delivered: '已送达',
  completed: '已完成',
  cancelled: '已取消'
};

export const orderStatusColors: Record<StoreOrder['status'], string> = {
  draft: 'default',
  confirmed: 'blue',
  producing: 'orange',
  shipped: 'cyan',
  delivered: 'green',
  completed: 'success',
  cancelled: 'red'
};
