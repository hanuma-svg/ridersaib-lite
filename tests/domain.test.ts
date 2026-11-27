import { describe, expect, it } from 'vitest';
import {
  calculateAverageEarningPerMin,
  calculateEffectiveRatePerMin,
  calculateWeeklyWaitLoss,
  estimateRideMinutes,
  rankOrders,
} from '@/lib/domain/orders';
import { computeShiftKpis, rankRidersForPool } from '@/lib/domain/shifts';
import { computeRestaurantWaitStats } from '@/lib/domain/wait';

describe('Order effective ₹/min and ranking logic', () => {
  it('estimates ride time at 3 min/km (~20 km/h)', () => {
    expect(estimateRideMinutes(4)).toBe(12);
    expect(estimateRideMinutes(0)).toBe(0);
  });

  it('computes effective ₹/min = payout / (ride + wait)', () => {
    // 2 km => 6 min ride + 4 min wait = 10 min total; ₹80 / 10 = ₹8.00/min
    expect(
      calculateEffectiveRatePerMin({ distance_km: 2, payout_inr: 80, wait_minutes: 4 }),
    ).toBe(8);
  });

  it('ranks orders descending by effective ₹/min and marks the top one as best', () => {
    const ranked = rankOrders([
      { id: 'slow', distance_km: 5, payout_inr: 90, wait_minutes: 15 }, // 90 / 30 = 3.00
      { id: 'fast', distance_km: 2, payout_inr: 75, wait_minutes: 4 }, // 75 / 10 = 7.50
      { id: 'mid', distance_km: 3, payout_inr: 66, wait_minutes: 2 }, // 66 / 11 = 6.00
    ]);

    expect(ranked.map((r) => r.order.id)).toEqual(['fast', 'mid', 'slow']);
    expect(ranked[0].isBest).toBe(true);
    expect(ranked[1].isBest).toBe(false);
    expect(ranked[2].isBest).toBe(false);
  });

  it('uses ₹4/min fallback when rider has no orders logged', () => {
    expect(calculateAverageEarningPerMin([])).toEqual({ rate: 4, usedFallback: true });
  });

  it('calculates weekly unpaid wait loss using orders average rate', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const summary = calculateWeeklyWaitLoss(
      [
        { arrived_at: '2026-11-26T10:00:00.000Z', wait_minutes: 20 },
        { arrived_at: '2026-11-25T10:00:00.000Z', wait_minutes: 10 },
        { arrived_at: '2026-11-10T10:00:00.000Z', wait_minutes: 99 }, // older than 7 days
      ],
      [{ distance_km: 2, payout_inr: 60, wait_minutes: 4 }], // 60 / 10 = ₹6/min
      now,
    );

    expect(summary).toEqual({
      totalWaitMinutes: 30,
      earningRatePerMin: 6,
      estimatedLostInr: 180,
      usedFallbackRate: false,
    });
  });
});

describe('Rider pool ranking and store KPI logic', () => {
  it('filters out unavailable riders and ranks by rating desc, then tenure desc', () => {
    const ranked = rankRidersForPool([
      { id: '1', name: 'A', rating: 4.7, tenure_months: 12, verified: true, available: true },
      { id: '2', name: 'B', rating: 4.9, tenure_months: 4, verified: false, available: true },
      { id: '3', name: 'C', rating: 4.9, tenure_months: 10, verified: true, available: true },
      { id: '4', name: 'D', rating: 5.0, tenure_months: 24, verified: true, available: false },
    ]);

    expect(ranked.map((r) => r.id)).toEqual(['3', '2', '1']);
  });

  it('computes filled % and vacancy % accurately across active shifts', () => {
    const kpis = computeShiftKpis(
      [
        {
          riders_needed: 10,
          status: 'open',
          responses: [
            { status: 'accepted' },
            { status: 'accepted' },
            { status: 'accepted' },
            { status: 'invited' },
            { status: 'declined' },
          ],
        },
        {
          riders_needed: 5,
          status: 'filled',
          responses: Array.from({ length: 5 }, () => ({ status: 'accepted' as const })),
        },
        {
          riders_needed: 4,
          status: 'cancelled',
          responses: [],
        },
      ],
      18,
    );

    expect(kpis).toEqual({
      activeShiftRequests: 2,
      totalSlots: 15,
      filledSlots: 8,
      unfilledSlots: 7,
      slotsFilledPct: 53,
      vacancyPct: 47,
      availableRidersInZone: 18,
    });
  });
});

describe('Restaurant 60-minute wait stats', () => {
  it('computes average wait over last 60 minutes and maps to green/amber/red', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const stats = computeRestaurantWaitStats(
      'rest-1',
      [
        {
          restaurant_id: 'rest-1',
          type: 'wait_time',
          value_minutes: 20,
          created_at: '2026-11-27T11:30:00.000Z',
        },
        {
          restaurant_id: 'rest-1',
          type: 'wait_time',
          value_minutes: 24,
          created_at: '2026-11-27T11:50:00.000Z',
        },
        {
          restaurant_id: 'rest-1',
          type: 'wait_time',
          value_minutes: 5,
          created_at: '2026-11-27T09:00:00.000Z', // older than 60m
        },
      ],
      now,
    );

    expect(stats).toEqual({
      avgWaitMinutes: 22,
      reportCount: 2,
      status: 'red',
    });
  });
});
