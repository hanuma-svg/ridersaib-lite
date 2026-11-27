'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Star, Calendar, MapPin, LogOut, Loader2 } from 'lucide-react';
import type { User, Zone } from '@/lib/types/database';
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
          title: 'Update failed',
          description: data.error ?? 'Could not save changes',
          variant: 'error',
        });
        return;
      }

      setUser(data.user);
      pushToast({
        title: 'Profile updated',
        description:
          typeof updates.available === 'boolean'
            ? updates.available
              ? 'You are now visible in the store shift pool'
              : 'You are hidden from new shift invites'
            : 'Home zone updated',
        variant: 'success',
      });
      router.refresh();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not update profile',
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
      <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-950">{user.name}</h1>
              {user.verified && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200"
                  title="Verified Rider"
                >
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">{user.phone}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              Rider Rating
            </div>
            <p className="text-2xl font-extrabold text-slate-950 mt-1">
              {Number(user.rating).toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Calendar className="w-4 h-4 text-orange-600" />
              Tenure
            </div>
            <p className="text-2xl font-extrabold text-slate-950 mt-1">
              {user.tenure_months} <span className="text-sm font-semibold text-slate-500">mo</span>
            </p>
          </div>
        </div>
      </div>

      {/* Availability Toggle */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-950">Available for Dark Store Shifts</p>
          <p className="text-xs text-slate-500 mt-0.5">
            When enabled, zone stores can invite you to guaranteed hourly shifts
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void updateProfile({ available: !user.available })}
          aria-pressed={user.available}
          className={`relative w-14 h-8 rounded-full transition-colors shrink-0 cursor-pointer ${
            user.available ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              user.available ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Home Zone Selector */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2">
        <label
          htmlFor="profile-zone"
          className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
        >
          <MapPin className="w-4 h-4 text-orange-600" />
          Home Zone (Bengaluru)
        </label>
        <div className="flex items-center gap-2">
          <select
            id="profile-zone"
            disabled={saving}
            value={user.zone_id}
            onChange={(e) => void updateProfile({ zone_id: e.target.value })}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          {saving && <Loader2 className="w-4 h-4 animate-spin text-orange-600" />}
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full py-3 rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" /> Sign Out
      </button>
    </div>
  );
}
