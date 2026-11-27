import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Store, LogOut } from 'lucide-react';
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
    <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#1c1917]">
      <DemoBanner />

      <header className="sticky top-0 z-30 bg-[#1c1917] text-[#f6f5f2] border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg">
            <span className="w-8 h-8 rounded-lg bg-[#292524] border border-stone-700 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <path d="M7 16L11 5H16L13.5 11H18.5L9.5 20L11.5 14H7V16Z" fill="#EA580C" />
              </svg>
            </span>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm tracking-tight">RiderSaib</span>
              <span className="text-stone-500 text-xs">/</span>
              <span className="text-xs font-medium text-stone-300">Store ops</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-stone-300">
              <Store className="w-3.5 h-3.5 text-[#ea580c]" />
              {session.name}
            </span>
            <Link
              href="/login"
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-200 hover:text-white rounded-lg bg-[#292524] border border-stone-700"
            >
              <LogOut className="w-3.5 h-3.5" /> Switch account
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">{children}</main>
    </div>
  );
}
