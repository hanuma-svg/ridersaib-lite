'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Star, LogOut, Loader2 } from 'lucide-react';
import type { User, Zone } from '@/lib/types/database';
import { formatIndianPhone } from '@/lib/format';
import { useToast } from '@/components/ui/ToastProvider';

export function ProfileClient({
  initialUser,
  zones,
}: {
  initialUser: User;
  zones: Zone[];
}) {
  const [user, setUser] = useState(initialUser);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const { pushToast } = useToast();

  async function updateProfile(updates: { available?: boolean; zone_id?: string }) {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        pushToast({
          title: 'Could not save changes',
          description: data.error ?? 'Try again.',
          variant: 'error',
        });
        return;
      }

      setUser(data.user);
      pushToast({
        title: 'Profile saved',
        description:
          typeof updates.available === 'boolean'
            ? updates.available
              ? 'Stores in your zone can now invite you to shifts.'
              : 'Hidden from new shift invites.'
            : 'Home zone updated.',
        variant: 'success',
      });
      router.refresh();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach the server. Try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* Rider summary ledger */}
      <section className="rounded-xl bg-white border border-[#e2dfd7] overflow-hidden">
        <div className="p-4 flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-lg font-bold text-[#1c1917]">{user.name}</h1>
            <p className="text-sm text-[#57534e] mt-0.5 tabular-nums">
              {formatIndianPhone(user.phone)}
            </p>
          </div>
          {user.verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold">
              <BadgeCheck className="w-3.5 h-3.5" /> Verified
            </span>
          )}
        </div>

        <dl className="grid grid-cols-2 border-t border-[#e2dfd7] divide-x divide-[#e2dfd7] tabular-nums">
          <div className="p-4">
            <dt className="text-xs text-[#57534e]">Rating</dt>
            <dd className="font-display text-2xl font-bold text-[#1c1917] mt-1 inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              {Number(user.rating).toFixed(2)}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs text-[#57534e]">Tenure</dt>
            <dd className="font-display text-2xl font-bold text-[#1c1917] mt-1">
              {user.tenure_months} <span className="text-sm font-normal text-[#57534e]">months</span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Settings list */}
      <section className="rounded-xl bg-white border border-[#e2dfd7] divide-y divide-[#e2dfd7]">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#1c1917]">Available for store shifts</p>
            <p className="text-xs text-[#57534e] mt-0.5">
              Show your profile in the zone pool for fixed-pay dark-store shifts.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void updateProfile({ available: !user.available })}
            aria-pressed={user.available}
            aria-label="Toggle availability for store shifts"
            className="min-h-[48px] min-w-[60px] flex items-center justify-end cursor-pointer"
          >
            <span
              className={`relative inline-block w-14 h-8 rounded-full transition-colors ${
                user.available ? 'bg-emerald-700' : 'bg-stone-300'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                  user.available ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        <div className="p-4 space-y-2">
          <label htmlFor="profile-zone" className="block text-xs font-semibold text-[#1c1917]">
            Home zone
          </label>
          <div className="flex items-center gap-2">
            <select
              id="profile-zone"
              disabled={saving}
              value={user.zone_id}
              onChange={(e) => void updateProfile({ zone_id: e.target.value })}
              className="flex-1 min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
            {saving && <Loader2 className="w-4 h-4 animate-spin text-[#c2410c]" />}
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full min-h-[48px] rounded-lg border border-rose-300 bg-rose-50 text-rose-900 text-sm font-semibold hover:bg-rose-100 flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </div>
  );
}
