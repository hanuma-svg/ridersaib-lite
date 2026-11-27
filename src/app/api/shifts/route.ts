import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createShiftRequestSchema } from '@/lib/validation/schemas';
import { computeShiftKpis } from '@/lib/domain/shifts';
import type { ShiftResponseStatus, ShiftStatus } from '@/lib/types/database';

interface ShiftResponseRow {
  id: string;
  shift_request_id: string;
  rider_id: string;
  status: ShiftResponseStatus;
  responded_at: string | null;
  rider?: { id: string; name: string; rating: number; tenure_months: number; verified: boolean } | null;
}

interface ShiftRow {
  id: string;
  store_id: string;
  zone_id: string;
  riders_needed: number;
  start_time: string;
  end_time: string;
  hourly_rate_inr: number;
  status: ShiftStatus;
  created_at: string;
  store: { id: string; name: string; brand: string } | null;
  zone: { id: string; name: string } | null;
  shift_responses: ShiftResponseRow[];
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope');
    const zoneId = searchParams.get('zoneId');
    const supabase = getSupabaseAdmin();

    if (scope === 'rider') {
      const { data, error } = await supabase
        .from('shift_responses')
        .select(
          `id, shift_request_id, rider_id, status, responded_at,
           shift:shift_requests(id, store_id, zone_id, riders_needed, start_time, end_time, hourly_rate_inr, status, created_at,
             store:stores(id, name, brand),
             zone:zones(id, name)
           )`,
        )
        .eq('rider_id', session.id)
        .order('shift_request_id', { ascending: false });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ invitations: data ?? [] });
    }

    let query = supabase
      .from('shift_requests')
      .select(
        `id, store_id, zone_id, riders_needed, start_time, end_time, hourly_rate_inr, status, created_at,
         store:stores(id, name, brand),
         zone:zones(id, name),
         shift_responses(id, shift_request_id, rider_id, status, responded_at,
           rider:users(id, name, rating, tenure_months, verified)
         )`,
      )
      .order('created_at', { ascending: false });

    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const [{ data: shifts, error: shiftsError }, { count: availableRidersCount }] =
      await Promise.all([
        query.returns<ShiftRow[]>(),
        supabase
          .from('users')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'rider')
          .eq('available', true)
          .match(zoneId ? { zone_id: zoneId } : {}),
      ]);

    if (shiftsError) {
      return NextResponse.json({ error: shiftsError.message }, { status: 500 });
    }

    const shiftList = shifts ?? [];
    const kpis = computeShiftKpis(
      shiftList.map((s) => ({
        riders_needed: s.riders_needed,
        status: s.status,
        responses: s.shift_responses ?? [],
      })),
      availableRidersCount ?? 0,
    );

    return NextResponse.json({ shifts: shiftList, kpis });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load shifts';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'store_manager') {
    return NextResponse.json({ error: 'Only store managers can post shifts' }, { status: 403 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = createShiftRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid shift payload' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    let storeId = parsed.data.store_id;

    if (!storeId) {
      const { data: storeByZone } = await supabase
        .from('stores')
        .select('id')
        .eq('zone_id', parsed.data.zone_id)
        .limit(1)
        .maybeSingle<{ id: string }>();

      if (storeByZone) {
        storeId = storeByZone.id;
      } else {
        const { data: managerStore } = await supabase
          .from('stores')
          .select('id')
          .eq('manager_id', session.id)
          .limit(1)
          .maybeSingle<{ id: string }>();
        storeId = managerStore?.id;
      }
    }

    if (!storeId) {
      return NextResponse.json({ error: 'No dark store found for selected zone' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('shift_requests')
      .insert({
        store_id: storeId,
        zone_id: parsed.data.zone_id,
        riders_needed: parsed.data.riders_needed,
        start_time: parsed.data.start_time,
        end_time: parsed.data.end_time,
        hourly_rate_inr: parsed.data.hourly_rate_inr,
        status: 'open',
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ shift: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create shift request';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
