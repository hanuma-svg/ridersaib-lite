import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { Restaurant } from '@/lib/types/database';
import { WaitTimerClient } from '@/components/rider/WaitTimerClient';

export const metadata: Metadata = {
  title: 'Wait Timer',
};

export default async function RiderTimerPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }

  const supabase = getSupabaseAdmin();
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('*')
    .eq('zone_id', session.zone_id)
    .order('name')
    .returns<Restaurant[]>();

  return <WaitTimerClient restaurants={restaurants ?? []} />;
}
