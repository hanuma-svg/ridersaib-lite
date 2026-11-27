import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { OrderQueueClient } from '@/components/rider/OrderQueueClient';

export const metadata: Metadata = {
  title: 'Order Queue',
};

export default async function RiderOrdersPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }

  return <OrderQueueClient />;
}
