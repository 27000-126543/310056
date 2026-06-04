import { StoreModel } from '../models/Store';
import { StoreOrderModel } from '../models/OrderProduction';
import { DeliveryRouteModel } from '../models/DeliveryFinance';
import { generateOrderNo } from '../utils/generator';
import dayjs from 'dayjs';

interface StorePoint {
  storeId: string;
  longitude: number;
  latitude: number;
  orderIds: string[];
}

interface RouteResult {
  stores: {
    storeId: string;
    sequence: number;
    distance: number;
    estimatedTime: number;
    orderIds: string[];
  }[];
  totalDistance: number;
  totalEstimatedTime: number;
}

const KITCHEN_COORD = { longitude: 116.4074, latitude: 39.9042 };
const AVERAGE_SPEED = 30;
const TRAFFIC_FACTORS = {
  'normal': 1.0,
  'light': 0.8,
  'heavy': 1.3,
  'congested': 1.6
};

const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

const calculateDistanceMatrix = (points: StorePoint[]): number[][] => {
  const allPoints = [
    { longitude: KITCHEN_COORD.longitude, latitude: KITCHEN_COORD.latitude },
    ...points
  ];
  
  const matrix: number[][] = [];
  for (let i = 0; i < allPoints.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < allPoints.length; j++) {
      if (i === j) {
        matrix[i][j] = 0;
      } else {
        matrix[i][j] = haversineDistance(
          allPoints[i].latitude, allPoints[i].longitude,
          allPoints[j].latitude, allPoints[j].longitude
        );
      }
    }
  }
  return matrix;
};

const nearestNeighbor = (
  distanceMatrix: number[][],
  timeWindows?: { start: number; end: number }[]
): { path: number[]; totalDistance: number } => {
  const n = distanceMatrix.length;
  const visited = new Set<number>([0]);
  const path = [0];
  let totalDistance = 0;
  let current = 0;

  while (visited.size < n) {
    let nearest = -1;
    let minDistance = Infinity;

    for (let i = 0; i < n; i++) {
      if (!visited.has(i) && distanceMatrix[current][i] < minDistance) {
        minDistance = distanceMatrix[current][i];
        nearest = i;
      }
    }

    if (nearest === -1) break;

    path.push(nearest);
    totalDistance += minDistance;
    visited.add(nearest);
    current = nearest;
  }

  path.push(0);
  totalDistance += distanceMatrix[current][0];

  return { path, totalDistance: Math.round(totalDistance * 10) / 10 };
};

const twoOpt = (
  distanceMatrix: number[][],
  initialPath: number[]
): { path: number[]; totalDistance: number } => {
  let path = [...initialPath];
  let improved = true;
  const n = path.length;

  while (improved) {
    improved = false;
    let bestDistance = calculateTotalDistance(distanceMatrix, path);

    for (let i = 1; i < n - 2; i++) {
      for (let j = i + 1; j < n - 1; j++) {
        const newPath = twoOptSwap(path, i, j);
        const newDistance = calculateTotalDistance(distanceMatrix, newPath);

        if (newDistance < bestDistance) {
          path = newPath;
          bestDistance = newDistance;
          improved = true;
        }
      }
    }
  }

  return { path, totalDistance: calculateTotalDistance(distanceMatrix, path) };
};

const twoOptSwap = (path: number[], i: number, j: number): number[] => {
  const newPath = path.slice(0, i);
  newPath.push(...path.slice(i, j + 1).reverse());
  newPath.push(...path.slice(j + 1));
  return newPath;
};

const calculateTotalDistance = (distanceMatrix: number[][], path: number[]): number => {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    total += distanceMatrix[path[i]][path[i + 1]];
  }
  return Math.round(total * 10) / 10;
};

export const optimizeDeliveryRoutes = async (
  deliveryDate: Date,
  trafficCondition: keyof typeof TRAFFIC_FACTORS = 'normal'
): Promise<void> => {
  const deliveryDay = dayjs(deliveryDate).startOf('day').toDate();
  const nextDay = dayjs(deliveryDay).add(1, 'day').toDate();

  const confirmedOrders = await StoreOrderModel.find({
    status: 'confirmed',
    deliveryDate: {
      $gte: deliveryDay,
      $lt: nextDay
    }
  });

  if (confirmedOrders.length === 0) return;

  const orderGroups = new Map<string, string[]>();
  confirmedOrders.forEach(order => {
    const storeId = order.storeId.toString();
    if (!orderGroups.has(storeId)) {
      orderGroups.set(storeId, []);
    }
    orderGroups.get(storeId)!.push(order._id.toString());
  });

  const storeIds = Array.from(orderGroups.keys());
  const stores = await StoreModel.find({ _id: { $in: storeIds } });

  const points: StorePoint[] = stores.map(store => ({
    storeId: store._id.toString(),
    longitude: store.longitude,
    latitude: store.latitude,
    orderIds: orderGroups.get(store._id.toString())!
  }));

  const distanceMatrix = calculateDistanceMatrix(points);
  const trafficFactor = TRAFFIC_FACTORS[trafficCondition];

  const { path: initialPath, totalDistance: initialTotalDistance } = nearestNeighbor(distanceMatrix);
  const { path: optimizedPath, totalDistance: optimizedTotalDistance } = twoOpt(distanceMatrix, initialPath);

  const routeStores = [];
  let cumulativeDistance = 0;
  let cumulativeTime = 0;

  for (let i = 1; i < optimizedPath.length - 1; i++) {
    const pointIndex = optimizedPath[i] - 1;
    const point = points[pointIndex];
    const distance = distanceMatrix[optimizedPath[i - 1]][optimizedPath[i]];
    const estimatedTime = (distance / AVERAGE_SPEED) * trafficFactor * 60;

    cumulativeDistance += distance;
    cumulativeTime += estimatedTime;

    routeStores.push({
      storeId: point.storeId,
      sequence: i,
      distance: Math.round(distance * 10) / 10,
      estimatedTime: Math.round(estimatedTime),
      orderIds: point.orderIds
    });
  }

  const adjustedTotalDistance = Math.round(optimizedTotalDistance * 10) / 10;
  const adjustedTotalTime = Math.round((adjustedTotalDistance / AVERAGE_SPEED) * trafficFactor * 60);

  await DeliveryRouteModel.create({
    routeNo: generateOrderNo('RT'),
    deliveryDate: deliveryDay,
    stores: routeStores,
    totalDistance: adjustedTotalDistance,
    totalEstimatedTime: adjustedTotalTime,
    status: 'planned'
  });
};

export const calculateDeliveryCost = (distance: number, weight: number): number => {
  const baseCost = 50;
  const distanceCost = distance * 2.5;
  const weightCost = weight * 1.2;
  return Math.round((baseCost + distanceCost + weightCost) * 100) / 100;
};
