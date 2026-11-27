import { redirect } from 'next/navigation';
import Link from 'next/link';
import { LogOut } from 'lucide-react';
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
    <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#1c1917]">
      <DemoBanner />

      <header className="sticky top-0 z-30 bg-[#1c1917] text-[#f6f5f2] border-b border-stone-800">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 rounded-lg">
            <span className="w-8 h-8 rounded-lg bg-[#292524] border border-stone-700 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <path d="M7 16L11 5H16L13.5 11H18.5L9.5 20L11.5 14H7V16Z" fill="#EA580C" />
              </svg>
            </span>
            <div className="leading-tight min-w-0">
              <span className="font-display font-bold text-sm tracking-tight block">RiderSaib</span>
              <span className="block text-[11px] text-stone-300 truncate">{session.name}</span>
            </div>
          </Link>

          <Link
            href="/login"
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-200 hover:text-white rounded-lg border border-stone-700 bg-[#292524] shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-32">{children}</main>

      <RiderBottomNav pendingInvites={pendingInvites} />
    </div>
  );
}
