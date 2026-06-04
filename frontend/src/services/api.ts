import axios from 'axios';
import {
  User, Store, Dish, Material, Supplier,
  DemandForecastItem, StoreOrder, ProductionPlan,
  PurchaseOrder, MaterialRequirement, InventoryItem,
  ProductionRecord, DeliveryRoute, DeliveryTask,
  ReturnRequest, FinanceReport
} from '../types';

export const api = {
  auth: {
    login: (username: string, password: string) =>
      axios.post('/api/auth/login', { username, password }),
    getCurrentUser: () => axios.get<User>('/api/auth/me'),
    changePassword: (oldPassword: string, newPassword: string) =>
      axios.post('/api/auth/change-password', { oldPassword, newPassword })
  },

  base: {
    getStores: (status?: string) =>
      axios.get<Store[]>('/api/base/stores', { params: { status } }),
    getStore: (id: string) => axios.get<Store>(`/api/base/stores/${id}`),
    getDishes: (status?: string, category?: string) =>
      axios.get<Dish[]>('/api/base/dishes', { params: { status, category } }),
    getDish: (id: string) => axios.get<Dish>(`/api/base/dishes/${id}`),
    getMaterials: (status?: string, category?: string, supplierId?: string) =>
      axios.get<Material[]>('/api/base/materials', { params: { status, category, supplierId } }),
    getSuppliers: (status?: string) =>
      axios.get<Supplier[]>('/api/base/suppliers', { params: { status } })
  },

  orders: {
    getForecast: (storeId?: string, date?: string) =>
      axios.get<DemandForecastItem[]>('/api/forecast', { params: { storeId, date } }),
    generateForecast: (storeId: string, data: any) =>
      axios.post<DemandForecastItem[]>(`/api/forecast/${storeId}`, data),
    createOrder: (data: any) => axios.post<StoreOrder>('/api/orders', data),
    getOrders: (params?: any) => axios.get<StoreOrder[]>('/api/orders', { params }),
    getOrder: (id: string) => axios.get<StoreOrder>(`/api/orders/${id}`),
    updateOrderStatus: (id: string, status: string) =>
      axios.put<StoreOrder>(`/api/orders/${id}/status`, { status })
  },

  production: {
    generatePlan: (planDate?: string) =>
      axios.post<ProductionPlan>('/api/production-plans/generate', { planDate }),
    getPlans: (params?: any) => axios.get<ProductionPlan[]>('/api/production-plans', { params }),
    getMaterialRequirements: (planId: string) =>
      axios.get<MaterialRequirement[]>(`/api/production-plans/${planId}/materials`),
    
    createPurchaseOrder: (data: any) => axios.post<PurchaseOrder>('/api/purchase-orders', data),
    getPurchaseOrders: (params?: any) => axios.get<PurchaseOrder[]>('/api/purchase-orders', { params }),
    confirmPurchaseOrder: (id: string) =>
      axios.put<PurchaseOrder>(`/api/purchase-orders/${id}/confirm`),
    qualityInspection: (id: string, data: any) =>
      axios.post(`/api/purchase-orders/${id}/quality`, data),
    
    pickMaterials: (data: any) => axios.post('/api/production/pick', data),
    finishProduction: (data: any) => axios.post('/api/production/finish', data),
    getProductionRecords: (params?: any) => axios.get<ProductionRecord[]>('/api/production-records', { params }),
    
    getInventory: (params?: any) => axios.get<InventoryItem[]>('/api/inventory', { params })
  },

  delivery: {
    generateRoutes: (data?: any) =>
      axios.post<DeliveryRoute[]>('/api/delivery/routes/generate', data),
    getRoutes: (params?: any) => axios.get<DeliveryRoute[]>('/api/delivery/routes', { params }),
    getRoute: (id: string) => axios.get<DeliveryRoute>(`/api/delivery/routes/${id}`),
    assignDriver: (routeId: string, driverId: string, vehicleNo: string) =>
      axios.put(`/api/delivery/routes/${routeId}/assign-driver`, { driverId, vehicleNo }),
    confirmLoading: (routeId: string, taskIds: string[]) =>
      axios.post(`/api/delivery/routes/${routeId}/load`, { taskIds }),
    
    getTasks: (params?: any) => axios.get<DeliveryTask[]>('/api/delivery/tasks', { params }),
    confirmDelivery: (taskId: string) =>
      axios.post<DeliveryTask>(`/api/delivery/tasks/${taskId}/deliver`),
    
    getDrivers: () => axios.get<User[]>('/api/delivery/drivers'),
    
    createReturn: (data: FormData) =>
      axios.post<ReturnRequest>('/api/delivery/returns', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      }),
    getReturns: (params?: any) => axios.get<ReturnRequest[]>('/api/delivery/returns', { params }),
    getReturn: (id: string) => axios.get<ReturnRequest>(`/api/delivery/returns/${id}`),
    processReturn: (id: string, action: string) =>
      axios.put<ReturnRequest>(`/api/delivery/returns/${id}/process`, { action })
  },

  finance: {
    generateReport: (reportMonth?: string) =>
      axios.post<FinanceReport>('/api/finance/reports/generate', { reportMonth }),
    getReports: (params?: any) => axios.get<FinanceReport[]>('/api/finance/reports', { params }),
    getReport: (id: string) => axios.get<FinanceReport>(`/api/finance/reports/${id}`),
    
    getNotifications: (params?: any) =>
      axios.get('/api/finance/notifications', { params }),
    markNotificationRead: (id: string) =>
      axios.put(`/api/finance/notifications/${id}/read`),
    markAllNotificationsRead: () =>
      axios.post('/api/finance/notifications/read-all'),
    getUnreadCount: () =>
      axios.get<{ count: number }>('/api/finance/notifications/unread-count')
  }
};
