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
  createdAt: Date;
  updatedAt: Date;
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
  createdAt: Date;
  updatedAt: Date;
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
  createdAt: Date;
  updatedAt: Date;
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
  createdAt: Date;
  updatedAt: Date;
}

export interface Supplier {
  _id: string;
  code: string;
  name: string;
  contact: string;
  phone: string;
  address: string;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesHistory {
  _id: string;
  storeId: string;
  dishId: string;
  date: Date;
  quantity: number;
  weather: string;
  temperature: number;
  hasPromotion: boolean;
  promotionType?: string;
  createdAt: Date;
}

export interface DemandForecast {
  _id: string;
  storeId: string;
  dishId: string;
  forecastDate: Date;
  forecastQuantity: number;
  historicalQuantity: number;
  weatherFactor: number;
  promotionFactor: number;
  createdAt: Date;
}

export interface StoreOrder {
  _id: string;
  orderNo: string;
  storeId: string;
  orderDate: Date;
  deliveryDate: Date;
  items: { dishId: string; quantity: number; price: number }[];
  totalAmount: number;
  status: 'draft' | 'confirmed' | 'producing' | 'shipped' | 'delivered' | 'completed' | 'cancelled';
  remark?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductionPlan {
  _id: string;
  planNo: string;
  planDate: Date;
  items: {
    dishId: string;
    plannedQuantity: number;
    actualQuantity?: number;
    startBatchNo?: string;
    finishBatchNo?: string;
    status: 'pending' | 'producing' | 'completed';
  }[];
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseOrder {
  _id: string;
  orderNo: string;
  supplierId: string;
  items: {
    materialId: string;
    quantity: number;
    unitPrice: number;
    batchNo?: string;
    arriveDate?: Date;
    qualityStatus?: 'pending' | 'qualified' | 'unqualified';
    inspectorId?: string;
  }[];
  totalAmount: number;
  status: 'draft' | 'sent' | 'confirmed' | 'partial_arrived' | 'arrived' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export interface Inventory {
  _id: string;
  type: 'material' | 'semi_product' | 'product';
  itemId: string;
  batchNo: string;
  quantity: number;
  unit: string;
  productionDate?: Date;
  expiryDate: Date;
  location: string;
  status: 'normal' | 'expiring' | 'expired';
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductionRecord {
  _id: string;
  productionPlanId: string;
  dishId: string;
  operatorId: string;
  batchNo: string;
  materialBatches: { materialId: string; batchNo: string; quantity: number }[];
  produceQuantity: number;
  startTime: Date;
  endTime?: Date;
  status: 'picking' | 'producing' | 'completed';
  createdAt: Date;
}

export interface DeliveryRoute {
  _id: string;
  routeNo: string;
  driverId: string;
  vehicleNo: string;
  deliveryDate: Date;
  departureTime?: Date;
  arrivalTime?: Date;
  stores: {
    storeId: string;
    sequence: number;
    distance: number;
    estimatedTime: number;
    orderIds: string[];
  }[];
  totalDistance: number;
  totalEstimatedTime: number;
  status: 'planned' | 'loading' | 'in_transit' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryTask {
  _id: string;
  taskNo: string;
  routeId: string;
  storeOrderId: string;
  storeId: string;
  items: {
    dishId: string;
    quantity: number;
    batchNo: string;
  }[];
  status: 'pending' | 'loaded' | 'delivered' | 'returned';
  loadedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReturnRequest {
  _id: string;
  requestNo: string;
  storeId: string;
  storeOrderId: string;
  items: {
    dishId: string;
    batchNo: string;
    quantity: number;
    reason: string;
    photos: string[];
  }[];
  totalQuantity: number;
  autoDecision: 'accepted' | 'rejected';
  autoDecisionReason: string;
  expiryRatio: number;
  lossType: string;
  status: 'pending' | 'accepted' | 'rejected' | 'resolved';
  resolution?: 'redelivery' | 'scrap';
  createdAt: Date;
  updatedAt: Date;
}

export interface FinanceReport {
  _id: string;
  reportNo: string;
  reportMonth: string;
  storeReports: {
    storeId: string;
    deliveryCost: number;
    materialLossRate: number;
    grossMargin: number;
    salesAmount: number;
    costAmount: number;
  }[];
  overallDeliveryCost: number;
  overallLossRate: number;
  overallGrossMargin: number;
  createdAt: Date;
}

export interface Notification {
  _id: string;
  recipientId: string;
  recipientRole: UserRole;
  type: 'order' | 'quality' | 'production' | 'delivery' | 'return' | 'finance';
  title: string;
  content: string;
  relatedType: string;
  relatedId: string;
  attachmentUrl?: string;
  isRead: boolean;
  createdAt: Date;
}
