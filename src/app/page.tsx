import Link from 'next/link';
import {
  Zap,
  Bike,
  Store,
  MapPin,
  Clock,
  TrendingUp,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { getSession } from '@/lib/auth/session';

export default async function HomePage() {
  const session = await getSession();
  const riderHref = session?.role === 'rider' ? '/rider' : '/login?role=rider';
  const storeHref = session?.role === 'store_manager' ? '/store' : '/login?role=store_manager';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <DemoBanner />

      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-950 flex items-center justify-center shadow-sm">
              <Zap className="w-5 h-5 text-orange-500 fill-orange-500" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-950">RiderSaib</span>
              <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">
                Lite
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-500 text-xs font-medium">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              Bengaluru Live Prototype
            </span>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition text-xs sm:text-sm"
            >
              {session ? `Signed in (${session.name.split(' ')[0]})` : 'Demo Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-8 sm:pt-16 sm:pb-12">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-semibold mb-4">
              <MapPin className="w-3.5 h-3.5" />
              Koramangala · HSR Layout · Indiranagar
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.1]">
              RiderSaib — <span className="text-orange-600">The Only App You Need.</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Real-time zone intelligence and multi-app order math for Bengaluru delivery partners,
              paired with instant shift staffing for quick-commerce dark stores.
            </p>
          </div>

          {/* Two Big Entry Cards */}
          <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            <Link
              href={riderHref}
              className="group relative rounded-3xl bg-slate-950 text-white p-7 sm:p-8 shadow-xl shadow-slate-900/10 border border-slate-800 hover:border-orange-500 transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-orange-500/15 blur-2xl group-hover:bg-orange-500/25 transition" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-orange-500 text-slate-950 flex items-center justify-center mb-5 shadow-md">
                  <Bike className="w-6 h-6" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                  Mobile-first PWA
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1">I&apos;m a Rider</h2>
                <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                  Check live restaurant wait times on the map, track unpaid waiting loss in ₹, rank
                  Swiggy/Zomato/Zepto/Blinkit orders by effective ₹/min, and accept store shifts.
                </p>
              </div>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-orange-400 group-hover:translate-x-1 transition-transform">
                Open Rider App <ArrowRight className="w-4 h-4" />
              </div>
            </Link>

            <Link
              href={storeHref}
              className="group relative rounded-3xl bg-white text-slate-950 p-7 sm:p-8 shadow-lg shadow-slate-200/70 border-2 border-slate-200 hover:border-orange-500 transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-orange-100/70 blur-2xl group-hover:bg-orange-200/70 transition" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-orange-400 flex items-center justify-center mb-5 shadow-md">
                  <Store className="w-6 h-6" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-orange-600">
                  B2B Shift Dispatch
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1">I&apos;m a Dark Store</h2>
                <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                  Post surge shift requests, eliminate slot vacancies with ranked zone-ready riders,
                  invite the top N in one click, and watch fill-rates update in real time.
                </p>
              </div>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-900 group-hover:text-orange-600 group-hover:translate-x-1 transition-all">
                Open Store Dashboard <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </div>
        </section>

        {/* How it works strip */}
        <section className="border-t border-slate-200 bg-white py-10 sm:py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-5">
              How it works
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex gap-4 items-start">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">1. Crowd-sourced Zone Pulse</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Riders tap once to report 10/20/30+ min kitchen delays, traffic jams, or surges.
                    Map markers turn green, amber, or red live.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">2. Value Every Minute</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Log unpaid restaurant waits to see weekly ₹ lost, and compare multi-app offers by
                    effective ₹/min before accepting.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">3. Zero-Vacancy Dark Stores</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Store managers invite top-rated, high-tenure riders in the zone. Riders accept
                    in one tap and fill bars update instantly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
