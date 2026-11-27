import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createZoneReportSchema } from '@/lib/validation/schemas';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get('zoneId');
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? '30')));

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from('zone_reports')
      .select(
        'id, zone_id, restaurant_id, rider_id, type, value_minutes, note, created_at, rider:users(name), restaurant:restaurants(name)',
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ reports: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load reports';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = createZoneReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid report payload' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('zone_reports')
      .insert({
        zone_id: parsed.data.zone_id,
        restaurant_id: parsed.data.restaurant_id ?? null,
        rider_id: session.id,
        type: parsed.data.type,
        value_minutes: parsed.data.value_minutes ?? null,
        note: parsed.data.note,
      })
      .select(
        'id, zone_id, restaurant_id, rider_id, type, value_minutes, note, created_at, rider:users(name), restaurant:restaurants(name)',
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ report: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create report';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
