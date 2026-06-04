import dayjs from 'dayjs';

export const generateOrderNo = (prefix: string): string => {
  const dateStr = dayjs().format('YYYYMMDDHHmmss');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${dateStr}${random}`;
};

export const generateBatchNo = (type: string): string => {
  const dateStr = dayjs().format('YYYYMMDD');
  const random = Math.random().toString(36).substring(2, 4).toUpperCase();
  const timeStr = dayjs().format('HHmmss');
  return `${type}${dateStr}${timeStr}${random}`;
};

export const calculateExpiryStatus = (expiryDate: Date): 'normal' | 'expiring' | 'expired' => {
  const now = dayjs();
  const expiry = dayjs(expiryDate);
  const daysDiff = expiry.diff(now, 'day');
  
  if (daysDiff <= 0) return 'expired';
  if (daysDiff <= 7) return 'expiring';
  return 'normal';
};
