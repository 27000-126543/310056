import { ReturnRequestDocument } from '../models/DeliveryFinance';
import { DishModel } from '../models/Dish';
import { InventoryModel } from '../models/Inventory';
import dayjs from 'dayjs';

interface ReturnDecision {
  accepted: boolean;
  reason: string;
  expiryRatio: number;
  lossType: string;
}

const LOSS_TYPES = {
  QUALITY: 'quality',
  QUANTITY: 'quantity',
  PACKAGING: 'packaging',
  EXPIRED: 'expired',
  WRONG_ITEM: 'wrong_item',
  OTHER: 'other'
};

const ACCEPTABLE_LOSS_TYPES = [LOSS_TYPES.QUALITY, LOSS_TYPES.EXPIRED, LOSS_TYPES.WRONG_ITEM];
const MAX_ACCEPTABLE_EXPIRY_RATIO = 0.3;

export const calculateExpiryRatio = (expiryDate: Date, shelfLifeDays: number): number => {
  const now = dayjs();
  const expiry = dayjs(expiryDate);
  const daysRemaining = expiry.diff(now, 'day');
  const ratio = daysRemaining / shelfLifeDays;
  return Math.max(0, Math.min(1, Math.round(ratio * 100) / 100));
};

export const classifyLossType = (reason: string, expiryRatio: number): string => {
  const lowerReason = reason.toLowerCase();
  
  if (expiryRatio <= MAX_ACCEPTABLE_EXPIRY_RATIO) return LOSS_TYPES.EXPIRED;
  if (lowerReason.includes('坏') || lowerReason.includes('变质') || lowerReason.includes('味道') || lowerReason.includes('质量')) return LOSS_TYPES.QUALITY;
  if (lowerReason.includes('少') || lowerReason.includes('不够') || lowerReason.includes('数量')) return LOSS_TYPES.QUANTITY;
  if (lowerReason.includes('包装') || lowerReason.includes('损坏') || lowerReason.includes('漏')) return LOSS_TYPES.PACKAGING;
  if (lowerReason.includes('错') || lowerReason.includes('不对')) return LOSS_TYPES.WRONG_ITEM;
  
  return LOSS_TYPES.OTHER;
};

export const autoJudgeReturn = async (returnItem: {
  dishId: string;
  batchNo: string;
  quantity: number;
  reason: string;
}): Promise<ReturnDecision> => {
  const dish = await DishModel.findById(returnItem.dishId);
  if (!dish) {
    return {
      accepted: false,
      reason: '菜品不存在',
      expiryRatio: 0,
      lossType: LOSS_TYPES.OTHER
    };
  }

  const inventory = await InventoryModel.findOne({
    type: 'product',
    itemId: returnItem.dishId,
    batchNo: returnItem.batchNo
  });

  if (!inventory) {
    return {
      accepted: false,
      reason: '批次信息不存在',
      expiryRatio: 0,
      lossType: LOSS_TYPES.OTHER
    };
  }

  const expiryRatio = calculateExpiryRatio(inventory.expiryDate, dish.shelfLife);
  const lossType = classifyLossType(returnItem.reason, expiryRatio);

  if (lossType === LOSS_TYPES.EXPIRED) {
    return {
      accepted: true,
      reason: '商品已过期或即将过期',
      expiryRatio,
      lossType
    };
  }

  if (ACCEPTABLE_LOSS_TYPES.includes(lossType)) {
    return {
      accepted: true,
      reason: `属于可接受的退货类型: ${lossType}`,
      expiryRatio,
      lossType
    };
  }

  if (lossType === LOSS_TYPES.PACKAGING && expiryRatio < 0.5) {
    return {
      accepted: true,
      reason: '包装损坏且商品保质期过半',
      expiryRatio,
      lossType
    };
  }

  if (returnItem.quantity > 50) {
    return {
      accepted: true,
      reason: '大批量退货，人工审核',
      expiryRatio,
      lossType
    };
  }

  return {
    accepted: false,
    reason: `退货原因${returnItem.reason}不属于可接受范围，且商品保质期充足（剩余${Math.round(expiryRatio * 100)}%）`,
    expiryRatio,
    lossType
  };
};

export const determineResolution = (
  lossType: string,
  expiryRatio: number
): 'redelivery' | 'scrap' => {
  if (lossType === LOSS_TYPES.EXPIRED) return 'scrap';
  if (lossType === LOSS_TYPES.QUALITY) return 'scrap';
  if (expiryRatio < MAX_ACCEPTABLE_EXPIRY_RATIO) return 'scrap';
  if (lossType === LOSS_TYPES.QUANTITY) return 'redelivery';
  if (lossType === LOSS_TYPES.WRONG_ITEM) return 'redelivery';
  
  return expiryRatio > 0.5 ? 'redelivery' : 'scrap';
};

export const processReturnRequest = async (
  returnRequest: ReturnRequestDocument
): Promise<void> => {
  let allAccepted = true;
  let allRejected = true;
  const decisions: ReturnDecision[] = [];

  for (const item of returnRequest.items) {
    const decision = await autoJudgeReturn({
      dishId: item.dishId.toString(),
      batchNo: item.batchNo,
      quantity: item.quantity,
      reason: item.reason
    });
    decisions.push(decision);
    
    if (decision.accepted) {
      allRejected = false;
    } else {
      allAccepted = false;
    }
  }

  const finalDecision = allAccepted ? 'accepted' : (allRejected ? 'rejected' : 'accepted');
  const decisionReason = decisions.map(d => d.reason).join('; ');
  const avgExpiryRatio = decisions.reduce((sum, d) => sum + d.expiryRatio, 0) / decisions.length;
  const primaryLossType = decisions[0]?.lossType || LOSS_TYPES.OTHER;

  returnRequest.autoDecision = finalDecision;
  returnRequest.autoDecisionReason = decisionReason;
  returnRequest.expiryRatio = Math.round(avgExpiryRatio * 100) / 100;
  returnRequest.lossType = primaryLossType;
  returnRequest.status = finalDecision === 'rejected' ? 'rejected' : 'pending';
  
  if (finalDecision === 'accepted') {
    returnRequest.resolution = determineResolution(primaryLossType, avgExpiryRatio);
  }

  await returnRequest.save();
};
