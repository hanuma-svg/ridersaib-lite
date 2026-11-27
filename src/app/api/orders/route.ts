import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createOrderLogSchema } from '@/lib/validation/schemas';
import { rankOrders } from '@/lib/domain/orders';
import type { OrderLog } from '@/lib/types/database';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('orders_log')
      .select('*')
      .eq('rider_id', session.id)
      .order('created_at', { ascending: false })
      .limit(40)
      .returns<OrderLog[]>();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const normalized = (data ?? []).map((o) => ({
      ...o,
      distance_km: Number(o.distance_km),
      payout_inr: Number(o.payout_inr),
    }));

    return NextResponse.json({ rankedOrders: rankOrders(normalized) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load orders';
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
    const parsed = createOrderLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid order input' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('orders_log')
      .insert({
        rider_id: session.id,
        app: parsed.data.app,
        pickup: parsed.data.pickup,
        drop: parsed.data.drop,
        distance_km: parsed.data.distance_km,
        payout_inr: parsed.data.payout_inr,
        wait_minutes: parsed.data.wait_minutes,
      })
      .select('*')
      .single<OrderLog>();

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? 'Insert failed' }, { status: 500 });
    }

    return NextResponse.json({ order: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to log order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
