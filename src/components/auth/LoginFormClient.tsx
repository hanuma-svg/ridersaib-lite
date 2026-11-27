'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Bike, Loader2, Store } from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { useToast } from '@/components/ui/ToastProvider';
import type { UserRole } from '@/lib/types/database';

export function LoginFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pushToast } = useToast();

  const initialRole: UserRole =
    searchParams.get('role') === 'store_manager' ? 'store_manager' : 'rider';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [phone, setPhone] = useState(
    initialRole === 'store_manager' ? '+91 98765 43211' : '+91 98765 43210',
  );
  const [otp, setOtp] = useState('1234');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleRoleSwitch(nextRole: UserRole) {
    setRole(nextRole);
    setError(null);
    const compact = phone.replace(/\s+/g, '');
    if (compact === '+919876543210' || compact === '+919876543211') {
      setPhone(nextRole === 'store_manager' ? '+91 98765 43211' : '+91 98765 43210');
    }
  }

  async function handleOtpLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const compactPhone = phone.replace(/\s+/g, '');
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          phone: compactPhone,
          otp: otp.trim(),
          name: name.trim() ? name.trim() : undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { role: UserRole; name: string };
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Could not sign in. Check your phone number and OTP.');
        return;
      }

      pushToast({
        title: `Signed in as ${data.user.name}`,
        variant: 'success',
      });
      router.push(data.user.role === 'store_manager' ? '/store' : '/rider');
      router.refresh();
    } catch {
      setError('Network error. Check your connection and try again.');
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
      const data = (await res.json()) as {
        error?: string;
        user?: { role: UserRole; name: string };
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? 'Demo login failed. Make sure the database is seeded.');
        return;
      }

      pushToast({
        title: `Signed in as ${data.user.name}`,
        variant: 'success',
      });
      router.push(data.user.role === 'store_manager' ? '/store' : '/rider');
      router.refresh();
    } catch {
      setError('Network error during sign in. Try again.');
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#1c1917]">
      <DemoBanner />

      <div className="flex-1 flex flex-col justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-md mx-auto space-y-4">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#57534e] hover:text-[#1c1917]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>

          <div className="rounded-xl bg-white border border-[#e2dfd7] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#1c1917] flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
                  <path d="M7 16L11 5H16L13.5 11H18.5L9.5 20L11.5 14H7V16Z" fill="#EA580C" />
                </svg>
              </span>
              <div>
                <h1 className="font-display text-xl font-bold leading-tight text-[#1c1917]">
                  Sign in to RiderSaib
                </h1>
                <p className="text-xs text-[#57534e] mt-0.5">The Only App You Need</p>
              </div>
            </div>

            <form onSubmit={handleOtpLogin} className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-[#1c1917] mb-1.5">Role</span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#f6f5f2] border border-[#e2dfd7]">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('rider')}
                    className={`min-h-[48px] flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                      role === 'rider'
                        ? 'bg-white text-[#1c1917] border border-[#e2dfd7]'
                        : 'text-[#57534e] hover:text-[#1c1917]'
                    }`}
                  >
                    <Bike className="w-4 h-4" /> Rider
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('store_manager')}
                    className={`min-h-[48px] flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                      role === 'store_manager'
                        ? 'bg-white text-[#1c1917] border border-[#e2dfd7]'
                        : 'text-[#57534e] hover:text-[#1c1917]'
                    }`}
                  >
                    <Store className="w-4 h-4" /> Store manager
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-semibold text-[#1c1917] mb-1.5">
                  Mobile number
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3.5 text-sm tabular-nums bg-white"
                />
              </div>

              <div>
                <label htmlFor="otp" className="block text-xs font-semibold text-[#1c1917] mb-1.5">
                  4-digit OTP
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
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3.5 text-base font-mono tabular-nums tracking-[0.25em] bg-white"
                />
                <p className="text-xs text-[#57534e] mt-1">Use 1234 for demo sign in.</p>
              </div>

              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-[#1c1917] mb-1.5">
                  Your name (only for new numbers)
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3.5 text-sm bg-white"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-300 px-3.5 py-2.5 text-xs text-rose-900 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign in with OTP
              </button>
            </form>

            <div className="pt-4 border-t border-[#e2dfd7] space-y-2.5">
              <p className="text-xs font-semibold text-[#57534e]">Or open a demo account</p>
              <button
                type="button"
                disabled={demoLoading !== null}
                onClick={() => handleDemoLogin('rider')}
                className="w-full min-h-[48px] px-4 rounded-lg bg-[#1c1917] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-60 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {demoLoading === 'rider' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Bike className="w-4 h-4 text-[#ea580c]" />
                )}
                Login as demo rider
              </button>
              <button
                type="button"
                disabled={demoLoading !== null}
                onClick={() => handleDemoLogin('store_manager')}
                className="w-full min-h-[48px] px-4 rounded-lg border border-[#1c1917] bg-white text-[#1c1917] text-sm font-semibold hover:bg-[#f6f5f2] disabled:opacity-60 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {demoLoading === 'store_manager' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Store className="w-4 h-4 text-[#c2410c]" />
                )}
                Login as demo store manager
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
