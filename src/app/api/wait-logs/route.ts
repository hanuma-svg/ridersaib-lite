import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createWaitLogSchema } from '@/lib/validation/schemas';
import { calculateWeeklyWaitLoss } from '@/lib/domain/orders';
import type { OrderLog, WaitLog } from '@/lib/types/database';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const [{ data: waitLogs, error: waitError }, { data: orders, error: ordersError }] =
      await Promise.all([
        supabase
          .from('wait_logs')
          .select('id, rider_id, restaurant_id, app, arrived_at, picked_up_at, wait_minutes, restaurant:restaurants(name)')
          .eq('rider_id', session.id)
          .order('arrived_at', { ascending: false })
          .limit(30),
        supabase
          .from('orders_log')
          .select('distance_km, payout_inr, wait_minutes')
          .eq('rider_id', session.id)
          .returns<Pick<OrderLog, 'distance_km' | 'payout_inr' | 'wait_minutes'>[]>(),
      ]);

    if (waitError || ordersError) {
      return NextResponse.json(
        { error: waitError?.message ?? ordersError?.message ?? 'Query failed' },
        { status: 500 },
      );
    }

    const logs = (waitLogs ?? []) as Array<
      WaitLog & { restaurant: { name: string } | { name: string }[] | null }
    >;
    const weeklySummary = calculateWeeklyWaitLoss(logs, orders ?? []);

    return NextResponse.json({ waitLogs: logs, weeklySummary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load wait logs';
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
    const parsed = createWaitLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid wait log' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('wait_logs')
      .insert({
        rider_id: session.id,
        restaurant_id: parsed.data.restaurant_id,
        app: parsed.data.app,
        arrived_at: parsed.data.arrived_at,
        picked_up_at: parsed.data.picked_up_at,
        wait_minutes: parsed.data.wait_minutes,
      })
      .select('id, rider_id, restaurant_id, app, arrived_at, picked_up_at, wait_minutes, restaurant:restaurants(name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ waitLog: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save wait log';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
