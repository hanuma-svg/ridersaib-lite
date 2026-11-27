import type { ShiftResponseStatus, ShiftStatus } from '@/lib/types/database';

export interface RiderPoolCandidate {
  id: string;
  name: string;
  rating: number;
  tenure_months: number;
  verified: boolean;
  available: boolean;
}

export interface ShiftKpiInput {
  riders_needed: number;
  status: ShiftStatus;
  responses: Array<{ status: ShiftResponseStatus }>;
}

export interface ShiftKpis {
  activeShiftRequests: number;
  totalSlots: number;
  filledSlots: number;
  unfilledSlots: number;
  slotsFilledPct: number;
  vacancyPct: number;
  availableRidersInZone: number;
}

/**
 * Ranks available riders in a zone by rating descending, then tenure descending,
 * then verified status, then name ascending.
 */
export function rankRidersForPool<T extends RiderPoolCandidate>(riders: T[]): T[] {
  return [...riders]
    .filter((rider) => rider.available)
    .sort((a, b) => {
      if (b.rating !== a.rating) {
        return b.rating - a.rating;
      }
      if (b.tenure_months !== a.tenure_months) {
        return b.tenure_months - a.tenure_months;
      }
      if (a.verified !== b.verified) {
        return a.verified ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
}

/**
 * Computes store dashboard KPIs across active (open or filled) shift requests.
 */
export function computeShiftKpis(
  shifts: ShiftKpiInput[],
  availableRidersInZone: number,
): ShiftKpis {
  const activeShifts = shifts.filter((s) => s.status === 'open' || s.status === 'filled');

  let totalSlots = 0;
  let filledSlots = 0;

  for (const shift of activeShifts) {
    const acceptedCount = shift.responses.filter((r) => r.status === 'accepted').length;
    totalSlots += Math.max(0, shift.riders_needed);
    filledSlots += Math.min(Math.max(0, shift.riders_needed), acceptedCount);
  }

  const unfilledSlots = Math.max(0, totalSlots - filledSlots);
  const slotsFilledPct = totalSlots === 0 ? 0 : Math.round((filledSlots / totalSlots) * 100);
  const vacancyPct = totalSlots === 0 ? 0 : Math.round((unfilledSlots / totalSlots) * 100);

  return {
    activeShiftRequests: activeShifts.length,
    totalSlots,
    filledSlots,
    unfilledSlots,
    slotsFilledPct,
    vacancyPct,
    availableRidersInZone,
  };
}
