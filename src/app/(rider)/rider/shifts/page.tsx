import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { ShiftInvitesClient } from '@/components/rider/ShiftInvitesClient';

export const metadata: Metadata = {
  title: 'Shift Offers',
};

export default async function RiderShiftsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }

  return <ShiftInvitesClient riderId={session.id} />;
}
