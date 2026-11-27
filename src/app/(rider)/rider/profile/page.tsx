import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { User, Zone } from '@/lib/types/database';
import { ProfileClient } from '@/components/rider/ProfileClient';

export const metadata: Metadata = {
  title: 'Rider Profile',
};

export default async function RiderProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }

  const supabase = getSupabaseAdmin();
  const [{ data: user }, { data: zones }] = await Promise.all([
    supabase.from('users').select('*').eq('id', session.id).single<User>(),
    supabase.from('zones').select('*').order('name').returns<Zone[]>(),
  ]);

  if (!user) {
    redirect('/login?role=rider');
  }

  return <ProfileClient initialUser={user} zones={zones ?? []} />;
}
