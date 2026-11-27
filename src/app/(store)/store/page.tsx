import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { Zone } from '@/lib/types/database';
import { StoreDashboardClient } from '@/components/store/StoreDashboardClient';

export const metadata: Metadata = {
  title: 'Store Ops',
};

export default async function StorePage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=store_manager');
  }

  const supabase = getSupabaseAdmin();
  const { data: zones } = await supabase.from('zones').select('*').order('name').returns<Zone[]>();

  return <StoreDashboardClient zones={zones ?? []} initialZoneId={session.zone_id} />;
}
