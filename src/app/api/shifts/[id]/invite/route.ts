import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { inviteRidersSchema } from '@/lib/validation/schemas';
import { rankRidersForPool } from '@/lib/domain/shifts';
import type { ShiftRequest, User } from '@/lib/types/database';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'store_manager') {
    return NextResponse.json({ error: 'Only store managers can invite riders' }, { status: 403 });
  }

  try {
    const { id: shiftId } = await context.params;
    const body: unknown = await request.json();
    const parsed = inviteRidersSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid invite request' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: shift, error: shiftError } = await supabase
      .from('shift_requests')
      .select('*')
      .eq('id', shiftId)
      .single<ShiftRequest>();

    if (shiftError || !shift) {
      return NextResponse.json({ error: 'Shift request not found' }, { status: 404 });
    }

    const { data: existingResponses } = await supabase
      .from('shift_responses')
      .select('rider_id')
      .eq('shift_request_id', shiftId);

    const alreadyInvitedIds = new Set((existingResponses ?? []).map((r) => r.rider_id as string));

    let targetRiderIds: string[] = [];

    if (parsed.data.riderIds && parsed.data.riderIds.length > 0) {
      targetRiderIds = parsed.data.riderIds.filter((id) => !alreadyInvitedIds.has(id));
    } else {
      const topN = parsed.data.topN ?? shift.riders_needed;
      const { data: zoneRiders, error: ridersError } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'rider')
        .eq('zone_id', shift.zone_id)
        .eq('available', true)
        .returns<User[]>();

      if (ridersError) {
        return NextResponse.json({ error: ridersError.message }, { status: 500 });
      }

      const ranked = rankRidersForPool(
        (zoneRiders ?? [])
          .filter((r) => !alreadyInvitedIds.has(r.id))
          .map((r) => ({ ...r, rating: Number(r.rating) })),
      );
      targetRiderIds = ranked.slice(0, topN).map((r) => r.id);
    }

    if (targetRiderIds.length === 0) {
      return NextResponse.json({ invitedCount: 0, message: 'No eligible new riders to invite' });
    }

    const rows = targetRiderIds.map((riderId) => ({
      shift_request_id: shiftId,
      rider_id: riderId,
      status: 'invited' as const,
      responded_at: null,
    }));

    const { error: insertError } = await supabase.from('shift_responses').insert(rows);
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ invitedCount: rows.length }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to invite riders';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
