import { DishModel } from '../models/Dish';
import { StoreModel } from '../models/Store';
import { SalesHistoryModel, DemandForecastModel } from '../models/OrderProduction';
import dayjs from 'dayjs';

interface WeatherData {
  condition: string;
  temperature: number;
}

interface PromotionData {
  dishId: string;
  type: string;
  discount: number;
}

const weatherImpactMap: Record<string, number> = {
  '晴': 1.0,
  '多云': 1.0,
  '阴': 0.95,
  '小雨': 0.85,
  '中雨': 0.75,
  '大雨': 0.6,
  '雪': 0.7,
  '高温': 0.85,
  '低温': 0.9
};

const promotionImpactMap: Record<string, number> = {
  'discount': 1.3,
  'buy_one_get_one': 1.5,
  'new_product': 1.2,
  'festival': 1.4,
  'member': 1.15
};

export const calculateWeatherFactor = (weather: WeatherData): number => {
  let factor = weatherImpactMap[weather.condition] || 1.0;
  
  if (weather.temperature >= 35) {
    factor *= weatherImpactMap['高温'];
  } else if (weather.temperature <= 0) {
    factor *= weatherImpactMap['低温'];
  }
  
  return Math.round(factor * 100) / 100;
};

export const calculatePromotionFactor = (promotions: PromotionData[], dishId: string): number => {
  const dishPromotion = promotions.find(p => p.dishId === dishId);
  if (!dishPromotion) return 1.0;
  
  const factor = promotionImpactMap[dishPromotion.type] || 1.0;
  return Math.round(factor * 100) / 100;
};

export const calculateHistoricalAverage = async (
  storeId: string,
  dishId: string,
  days: number = 7
): Promise<number> => {
  const endDate = dayjs().startOf('day');
  const startDate = endDate.subtract(days, 'day');
  
  const salesHistory = await SalesHistoryModel.find({
    storeId,
    dishId,
    date: {
      $gte: startDate.toDate(),
      $lt: endDate.toDate()
    }
  });
  
  if (salesHistory.length === 0) return 0;
  
  const totalQuantity = salesHistory.reduce((sum, record) => sum + record.quantity, 0);
  return Math.round((totalQuantity / days) * 10) / 10;
};

export const generateDemandForecast = async (
  forecastDate: Date,
  weatherData: WeatherData,
  promotions: PromotionData[]
): Promise<void> => {
  const stores = await StoreModel.find({ status: 'active' });
  const dishes = await DishModel.find({ status: 'active' });
  
  const forecastDateDay = dayjs(forecastDate).startOf('day');
  const dayOfWeek = forecastDateDay.day();
  
  for (const store of stores) {
    for (const dish of dishes) {
      const historicalAvg = await calculateHistoricalAverage(store._id.toString(), dish._id.toString(), 14);
      
      const dayOfWeekFactor = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.2 : 1.0;
      const weatherFactor = calculateWeatherFactor(weatherData);
      const promotionFactor = calculatePromotionFactor(promotions, dish._id.toString());
      
      const forecastQuantity = Math.round(
        historicalAvg * dayOfWeekFactor * weatherFactor * promotionFactor
      );
      
      await DemandForecastModel.create({
        storeId: store._id,
        dishId: dish._id,
        forecastDate: forecastDateDay.toDate(),
        forecastQuantity: Math.max(forecastQuantity, 0),
        historicalQuantity: historicalAvg,
        weatherFactor,
        promotionFactor
      });
    }
  }
};

export const getForecastForStore = async (storeId: string, forecastDate: Date) => {
  const forecastDateDay = dayjs(forecastDate).startOf('day').toDate();
  
  const forecasts = await DemandForecastModel.find({
    storeId,
    forecastDate: forecastDateDay
  }).populate('dishId', 'code name unit price');
  
  return forecasts.map(f => ({
    dishId: f.dishId,
    forecastQuantity: f.forecastQuantity,
    historicalQuantity: f.historicalQuantity,
    weatherFactor: f.weatherFactor,
    promotionFactor: f.promotionFactor
  }));
};
