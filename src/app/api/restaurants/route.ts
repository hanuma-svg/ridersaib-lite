import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { computeRestaurantWaitStats } from '@/lib/domain/wait';
import type { Restaurant, ZoneReport } from '@/lib/types/database';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get('zoneId');
    const supabase = getSupabaseAdmin();

    let restQuery = supabase.from('restaurants').select('*').order('name', { ascending: true });
    if (zoneId) {
      restQuery = restQuery.eq('zone_id', zoneId);
    }

    const sixtyMinsAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    let reportsQuery = supabase
      .from('zone_reports')
      .select('restaurant_id, type, value_minutes, created_at')
      .eq('type', 'wait_time')
      .gte('created_at', sixtyMinsAgo);

    if (zoneId) {
      reportsQuery = reportsQuery.eq('zone_id', zoneId);
    }

    const [{ data: restaurants, error: restError }, { data: reports, error: repError }] =
      await Promise.all([
        restQuery.returns<Restaurant[]>(),
        reportsQuery.returns<
          Pick<ZoneReport, 'restaurant_id' | 'type' | 'value_minutes' | 'created_at'>[]
        >(),
      ]);

    if (restError || repError) {
      return NextResponse.json(
        { error: restError?.message ?? repError?.message ?? 'Query failed' },
        { status: 500 },
      );
    }

    const enriched = (restaurants ?? []).map((rest) => ({
      ...rest,
      waitStats: computeRestaurantWaitStats(rest.id, reports ?? []),
    }));

    return NextResponse.json({ restaurants: enriched });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load restaurants';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
