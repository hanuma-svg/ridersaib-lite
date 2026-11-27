import type { ZoneReport } from '@/lib/types/database';

export type WaitTrafficLight = 'green' | 'amber' | 'red' | 'unknown';

export interface RestaurantWaitStats {
  avgWaitMinutes: number | null;
  reportCount: number;
  status: WaitTrafficLight;
}

/**
 * Computes a restaurant's average reported wait time over the last 60 minutes
 * and maps it to green (<10m), amber (10-19m), or red (>=20m).
 */
export function computeRestaurantWaitStats(
  restaurantId: string,
  reports: Pick<ZoneReport, 'restaurant_id' | 'type' | 'value_minutes' | 'created_at'>[],
  now: Date = new Date(),
): RestaurantWaitStats {
  const cutoffMs = now.getTime() - 60 * 60 * 1000;

  const recentWaitReports = reports.filter((r) => {
    if (r.restaurant_id !== restaurantId || r.type !== 'wait_time' || r.value_minutes === null) {
      return false;
    }
    const ts = new Date(r.created_at).getTime();
    return !Number.isNaN(ts) && ts >= cutoffMs && ts <= now.getTime();
  });

  if (recentWaitReports.length === 0) {
    return { avgWaitMinutes: null, reportCount: 0, status: 'unknown' };
  }

  const total = recentWaitReports.reduce((acc, r) => acc + (r.value_minutes ?? 0), 0);
  const avgWaitMinutes = Math.round(total / recentWaitReports.length);

  let status: WaitTrafficLight = 'green';
  if (avgWaitMinutes >= 20) {
    status = 'red';
  } else if (avgWaitMinutes >= 10) {
    status = 'amber';
  }

  return {
    avgWaitMinutes,
    reportCount: recentWaitReports.length,
    status,
  };
}
