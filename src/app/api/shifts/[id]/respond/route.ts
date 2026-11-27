import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { respondShiftSchema } from '@/lib/validation/schemas';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'rider') {
    return NextResponse.json({ error: 'Only riders can respond to shift invites' }, { status: 403 });
  }

  try {
    const { id: shiftId } = await context.params;
    const body: unknown = await request.json();
    const parsed = respondShiftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid response' },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: updated, error: updateError } = await supabase
      .from('shift_responses')
      .update({
        status: parsed.data.status,
        responded_at: new Date().toISOString(),
      })
      .eq('shift_request_id', shiftId)
      .eq('rider_id', session.id)
      .select('*')
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: updateError?.message ?? 'Shift invitation not found' },
        { status: 404 },
      );
    }

    if (parsed.data.status === 'accepted') {
      const [{ data: shift }, { count }] = await Promise.all([
        supabase.from('shift_requests').select('id, riders_needed, status').eq('id', shiftId).single(),
        supabase
          .from('shift_responses')
          .select('id', { count: 'exact', head: true })
          .eq('shift_request_id', shiftId)
          .eq('status', 'accepted'),
      ]);

      if (shift && shift.status === 'open' && (count ?? 0) >= shift.riders_needed) {
        await supabase.from('shift_requests').update({ status: 'filled' }).eq('id', shiftId);
      }
    }

    return NextResponse.json({ response: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to respond to shift';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
