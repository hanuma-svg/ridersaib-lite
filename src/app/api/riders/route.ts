import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { rankRidersForPool } from '@/lib/domain/shifts';
import type { User } from '@/lib/types/database';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get('zoneId');
    const supabase = getSupabaseAdmin();

    let query = supabase.from('users').select('*').eq('role', 'rider');
    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const { data, error } = await query.returns<User[]>();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const allRiders = (data ?? []).map((u) => ({
      ...u,
      rating: Number(u.rating),
    }));
    const availablePool = rankRidersForPool(allRiders);

    return NextResponse.json({
      riders: availablePool,
      totalInZone: allRiders.length,
      availableCount: availablePool.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load rider pool';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
