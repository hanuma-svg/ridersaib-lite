import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Zap, LogOut } from 'lucide-react';
import { getSession } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { RiderBottomNav } from '@/components/rider/RiderBottomNav';

export default async function RiderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=rider');
  }
  if (session.role !== 'rider') {
    redirect('/store');
  }

  let pendingInvites = 0;
  try {
    const supabase = getSupabaseAdmin();
    const { count } = await supabase
      .from('shift_responses')
      .select('id', { count: 'exact', head: true })
      .eq('rider_id', session.id)
      .eq('status', 'invited');
    pendingInvites = count ?? 0;
  } catch {
    pendingInvites = 0;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <DemoBanner />

      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-sm tracking-tight">RiderSaib</span>
              <span className="block text-[10px] text-slate-400">
                {session.name}
              </span>
            </div>
          </Link>

          <form action="/api/auth/logout" method="POST">
            <LogoutButton />
          </form>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-24">{children}</main>

      <RiderBottomNav pendingInvites={pendingInvites} />
    </div>
  );
}

function LogoutButton() {
  return (
    <Link
      href="/login"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800"
      title="Switch account"
    >
      <LogOut className="w-3.5 h-3.5" />
      Switch
    </Link>
  );
}
