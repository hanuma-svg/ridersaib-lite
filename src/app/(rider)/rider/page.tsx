import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { Zone } from '@/lib/types/database';
import { ZonePulseClient } from '@/components/rider/ZonePulseClient';

export const metadata: Metadata = {
  title: 'Zone Pulse',
};

export default async function RiderPulsePage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }

  const supabase = getSupabaseAdmin();
  const [{ data: zones }, { count: pendingInvites }] = await Promise.all([
    supabase.from('zones').select('*').order('name').returns<Zone[]>(),
    supabase
      .from('shift_responses')
      .select('id', { count: 'exact', head: true })
      .eq('rider_id', session.id)
      .eq('status', 'invited'),
  ]);

  return (
    <ZonePulseClient
      zones={zones ?? []}
      initialZoneId={session.zone_id}
      pendingInvites={pendingInvites ?? 0}
    />
  );
}
