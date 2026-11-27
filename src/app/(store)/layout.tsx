import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Zap, Store, LogOut } from 'lucide-react';
import { getSession } from '@/lib/auth/session';
import { DemoBanner } from '@/components/ui/DemoBanner';

export default async function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (!session) {
    redirect('/login?role=store_manager');
  }
  if (session.role !== 'store_manager') {
    redirect('/rider');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />

      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center">
                <Zap className="w-5 h-5 text-slate-950 fill-slate-950" />
              </div>
              <div>
                <span className="font-bold text-base tracking-tight">RiderSaib</span>
                <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-orange-400">
                  Dark Store Ops
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300">
              <Store className="w-4 h-4 text-orange-400" />
              <span>{session.name}</span>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" /> Switch Account
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
