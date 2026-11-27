import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Bike, Store } from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'RiderSaib | The Only App You Need',
};

export default async function HomePage() {
  const session = await getSession();
  const riderHref = session?.role === 'rider' ? '/rider' : '/login?role=rider';
  const storeHref = session?.role === 'store_manager' ? '/store' : '/login?role=store_manager';

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#1c1917]">
      <DemoBanner />

      <header className="border-b border-[#e2dfd7] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg">
            <span className="w-8 h-8 rounded-lg bg-[#1c1917] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
                <path d="M7 16L11 5H16L13.5 11H18.5L9.5 20L11.5 14H7V16Z" fill="#EA580C" />
              </svg>
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-[#1c1917]">
              RiderSaib
            </span>
          </Link>

          <Link
            href={session ? (session.role === 'store_manager' ? '/store' : '/rider') : '/login'}
            className="min-h-[44px] px-4 inline-flex items-center rounded-lg border border-[#e2dfd7] bg-[#f6f5f2] text-[#1c1917] text-sm font-semibold hover:border-[#1c1917] transition"
          >
            {session ? `Open app (${session.name.split(' ')[0]})` : 'Sign in'}
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Asymmetric editorial hero */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
              Bengaluru · Koramangala · HSR Layout · Indiranagar
            </p>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1c1917] leading-[1.08]">
              RiderSaib.
              <span className="block text-[#c2410c] mt-1">The Only App You Need.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#57534e] leading-relaxed max-w-xl">
              Check restaurant pickup delays before you accept, track unpaid waiting in rupees,
              compare offers across delivery apps, and fill dark-store evening shifts from one
              zone pool.
            </p>

            <dl className="pt-4 border-t border-[#e2dfd7] grid grid-cols-3 gap-4 max-w-lg tabular-nums">
              <div>
                <dt className="text-xs text-[#57534e]">Kitchens tracked</dt>
                <dd className="font-display text-2xl font-bold text-[#1c1917] mt-0.5">25</dd>
              </div>
              <div className="border-l border-[#e2dfd7] pl-4">
                <dt className="text-xs text-[#57534e]">Zone riders</dt>
                <dd className="font-display text-2xl font-bold text-[#1c1917] mt-0.5">60+</dd>
              </div>
              <div className="border-l border-[#e2dfd7] pl-4">
                <dt className="text-xs text-[#57534e]">Bengaluru zones</dt>
                <dd className="font-display text-2xl font-bold text-[#1c1917] mt-0.5">3</dd>
              </div>
            </dl>
          </div>

          {/* Right: Two distinct role lanes */}
          <div className="lg:col-span-5 space-y-4">
            <section className="rounded-xl bg-[#1c1917] text-[#f6f5f2] p-6 border border-[#1c1917]">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#ea580c]">
                <Bike className="w-4 h-4" />
                Delivery partners
              </div>
              <h2 className="font-display text-xl font-bold mt-2">I am a rider</h2>
              <p className="text-sm text-stone-300 mt-2 leading-relaxed">
                See live kitchen wait times on the map, clock unpaid delays at the gate, and rank
                Swiggy, Zomato, Zepto, Blinkit, and Rapido orders by rupees per minute.
              </p>
              <Link
                href={riderHref}
                className="mt-5 min-h-[48px] w-full px-4 rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] inline-flex items-center justify-between transition"
              >
                <span>Open rider app</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </section>

            <section className="rounded-xl bg-white text-[#1c1917] p-6 border border-[#e2dfd7]">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                <Store className="w-4 h-4" />
                Dark-store operations
              </div>
              <h2 className="font-display text-xl font-bold mt-2">I run a dark store</h2>
              <p className="text-sm text-[#57534e] mt-2 leading-relaxed">
                Post surge shifts by zone, invite top-rated available riders in one click, and
                follow slot fill rates as riders accept.
              </p>
              <Link
                href={storeHref}
                className="mt-5 min-h-[48px] w-full px-4 rounded-lg border border-[#1c1917] bg-white text-[#1c1917] text-sm font-semibold hover:bg-[#f6f5f2] inline-flex items-center justify-between transition"
              >
                <span>Open store console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
