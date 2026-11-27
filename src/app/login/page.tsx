'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Bike, Store, Zap, ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { useToast } from '@/components/ui/ToastProvider';
import type { UserRole } from '@/lib/types/database';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pushToast } = useToast();

  const initialRole: UserRole =
    searchParams.get('role') === 'store_manager' ? 'store_manager' : 'rider';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [phone, setPhone] = useState(
    initialRole === 'store_manager' ? '+919876543211' : '+919876543210',
  );
  const [otp, setOtp] = useState('1234');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleRoleSwitch(nextRole: UserRole) {
    setRole(nextRole);
    setError(null);
    if (phone === '+919876543210' || phone === '+919876543211') {
      setPhone(nextRole === 'store_manager' ? '+919876543211' : '+919876543210');
    }
  }

  async function handleOtpLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          phone,
          otp,
          name: name.trim() ? name.trim() : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string; user?: { role: UserRole; name: string } };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Sign in failed');
        return;
      }

      pushToast({
        title: `Welcome, ${data.user.name}`,
        description: 'Signed in with demo session cookie',
        variant: 'success',
      });
      router.push(data.user.role === 'store_manager' ? '/store' : '/rider');
      router.refresh();
    } catch {
      setError('Network error while signing in');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(targetRole: UserRole) {
    setDemoLoading(targetRole);
    setError(null);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: targetRole }),
      });
      const data = (await res.json()) as { error?: string; user?: { role: UserRole; name: string } };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Demo login failed');
        return;
      }

      pushToast({
        title: `Signed in as ${data.user.name}`,
        description:
          data.user.role === 'rider' ? 'Opening Rider Zone Pulse...' : 'Opening Store Dashboard...',
        variant: 'success',
      });
      router.push(data.user.role === 'store_manager' ? '/store' : '/rider');
      router.refresh();
    } catch {
      setError('Network error during demo login');
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />

      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to RiderSaib
          </Link>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-xl bg-slate-950 flex items-center justify-center">
                <Zap className="w-5 h-5 text-orange-500 fill-orange-500" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-950 leading-tight">Sign in to RiderSaib</h1>
                <p className="text-xs text-slate-500">The Only App You Need</p>
              </div>
            </div>

            {/* One-Click Demo Logins */}
            <div className="mt-5 p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200/80 space-y-2.5">
              <p className="text-xs font-semibold text-orange-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                Instant 1-Click Demo Access
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemoLogin('rider')}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
                >
                  {demoLoading === 'rider' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Bike className="w-3.5 h-3.5 text-orange-400" />
                  )}
                  Login as demo rider
                </button>
                <button
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemoLogin('store_manager')}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 disabled:opacity-60 transition cursor-pointer"
                >
                  {demoLoading === 'store_manager' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Store className="w-3.5 h-3.5" />
                  )}
                  Login as demo store manager
                </button>
              </div>
            </div>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-400 font-medium">Or mock OTP login</span>
              </div>
            </div>

            <form onSubmit={handleOtpLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Role
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('rider')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      role === 'rider'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" /> Rider
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('store_manager')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      role === 'store_manager'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" /> Store Manager
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="otp" className="block text-xs font-semibold text-slate-700 mb-1">
                    4-Digit OTP
                  </label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="1234"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Use 1234 (any 4 digits)</p>
                </div>

                <div>
                  <label htmlFor="name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Name (new users)
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Verify &amp; Continue
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading sign in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
