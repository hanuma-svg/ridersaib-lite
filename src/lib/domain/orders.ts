export interface OrderRateInput {
  distance_km: number;
  payout_inr: number;
  wait_minutes: number;
}

export interface RankedOrder<T extends OrderRateInput> {
  order: T;
  estimatedRideMinutes: number;
  totalMinutes: number;
  effectiveRatePerMin: number;
  isBest: boolean;
}

export interface WaitLogSummaryInput {
  arrived_at: string;
  wait_minutes: number;
}

export interface WeeklyWaitLossSummary {
  totalWaitMinutes: number;
  earningRatePerMin: number;
  estimatedLostInr: number;
  usedFallbackRate: boolean;
}

/** Assumed average Bengaluru city delivery speed: 20 km/h => 3 min per km. */
export const BENGALURU_MINUTES_PER_KM = 3;
export const DEFAULT_FALLBACK_RATE_PER_MIN = 4;

/**
 * Estimates ride duration in minutes from route distance.
 */
export function estimateRideMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return 0;
  }
  return Number((distanceKm * BENGALURU_MINUTES_PER_KM).toFixed(1));
}

/**
 * Computes effective ₹/min = payout / (estimated ride time + expected wait).
 */
export function calculateEffectiveRatePerMin(order: OrderRateInput): number {
  const rideMinutes = estimateRideMinutes(order.distance_km);
  const waitMinutes = Math.max(0, order.wait_minutes);
  const totalMinutes = Math.max(1, rideMinutes + waitMinutes);
  return Number((order.payout_inr / totalMinutes).toFixed(2));
}

/**
 * Ranks orders descending by effective ₹/min and marks the top order as best.
 */
export function rankOrders<T extends OrderRateInput & { created_at?: string }>(
  orders: T[],
): RankedOrder<T>[] {
  const enriched = orders.map((order) => {
    const estimatedRideMinutes = estimateRideMinutes(order.distance_km);
    const totalMinutes = Number((estimatedRideMinutes + Math.max(0, order.wait_minutes)).toFixed(1));
    const effectiveRatePerMin = calculateEffectiveRatePerMin(order);
    return {
      order,
      estimatedRideMinutes,
      totalMinutes,
      effectiveRatePerMin,
      isBest: false,
    };
  });

  enriched.sort((a, b) => {
    if (b.effectiveRatePerMin !== a.effectiveRatePerMin) {
      return b.effectiveRatePerMin - a.effectiveRatePerMin;
    }
    if (b.order.payout_inr !== a.order.payout_inr) {
      return b.order.payout_inr - a.order.payout_inr;
    }
    return a.order.wait_minutes - b.order.wait_minutes;
  });

  if (enriched.length > 0) {
    enriched[0].isBest = true;
  }

  return enriched;
}

/**
 * Computes the rider's average earning rate (₹/min) across logged orders,
 * falling back to ₹4/min when no valid orders exist.
 */
export function calculateAverageEarningPerMin(
  orders: OrderRateInput[],
  fallbackRate = DEFAULT_FALLBACK_RATE_PER_MIN,
): { rate: number; usedFallback: boolean } {
  if (orders.length === 0) {
    return { rate: fallbackRate, usedFallback: true };
  }

  let totalPayout = 0;
  let totalMinutes = 0;

  for (const order of orders) {
    const rideMin = estimateRideMinutes(order.distance_km);
    const waitMin = Math.max(0, order.wait_minutes);
    totalPayout += Math.max(0, order.payout_inr);
    totalMinutes += rideMin + waitMin;
  }

  if (totalMinutes <= 0 || totalPayout <= 0) {
    return { rate: fallbackRate, usedFallback: true };
  }

  return {
    rate: Number((totalPayout / totalMinutes).toFixed(2)),
    usedFallback: false,
  };
}

/**
 * Summarizes unpaid waiting time over the trailing 7 days and estimates lost earnings.
 */
export function calculateWeeklyWaitLoss(
  waitLogs: WaitLogSummaryInput[],
  orders: OrderRateInput[],
  now: Date = new Date(),
): WeeklyWaitLossSummary {
  const cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const totalWaitMinutes = waitLogs.reduce((sum, log) => {
    const arrivedMs = new Date(log.arrived_at).getTime();
    if (Number.isNaN(arrivedMs) || arrivedMs < cutoffMs || arrivedMs > now.getTime()) {
      return sum;
    }
    return sum + Math.max(0, log.wait_minutes);
  }, 0);

  const { rate, usedFallback } = calculateAverageEarningPerMin(orders);
  const estimatedLostInr = Math.round(totalWaitMinutes * rate);

  return {
    totalWaitMinutes,
    earningRatePerMin: rate,
    estimatedLostInr,
    usedFallbackRate: usedFallback,
  };
}
