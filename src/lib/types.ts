export type TimeSeriesPoint = { date: string; value: number };
export type EventCount = { name: string; count: number; users: number };

export interface Overview {
  meta: {
    days: number;
    ga4Configured: boolean;
    generatedAt: string;
  };
  analytics: {
    snapshot: { dau: number; wau: number; mau: number } | null;
    totals: {
      totalUsers: number;
      newUsers: number;
      eventCount: number;
      sessions: number;
      avgSessionDuration: number;
    } | null;
    dailyActive: TimeSeriesPoint[];
    newUsersDaily: TimeSeriesPoint[];
    errors: string[];
  };
  events: {
    top: EventCount[];
    errors: string[];
  };
}

export type RestaurantRow = {
  id: string;
  name: string;
  views: number;
  coupons: number;
  redeemed: number;
};
export type CouponType = { code: string; count: number };

export interface Business {
  meta: {
    days: number;
    bigQueryConfigured: boolean;
    generatedAt: string;
  };
  coupons: { issued: number; redeemed: number; redeemRate: number } | null;
  restaurantViews: number | null;
  dailyCoupons: TimeSeriesPoint[];
  couponTypes: CouponType[];
  restaurants: RestaurantRow[];
  dailyFirstOpens: TimeSeriesPoint[];
  errors: string[];
}
