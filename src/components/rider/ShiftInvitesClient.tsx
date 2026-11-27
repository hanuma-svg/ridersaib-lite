'use client';

import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Check, X, Clock, MapPin, Loader2 } from 'lucide-react';
import type { ShiftResponseStatus } from '@/lib/types/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatInr, formatIstShiftWindow } from '@/lib/format';
import { useToast } from '@/components/ui/ToastProvider';
import { FeedSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';

interface ShiftInvitation {
  id: string;
  shift_request_id: string;
  rider_id: string;
  status: ShiftResponseStatus;
  responded_at: string | null;
  shift: {
    id: string;
    riders_needed: number;
    start_time: string;
    end_time: string;
    hourly_rate_inr: number;
    status: string;
    store: { id: string; name: string; brand: string } | null;
    zone: { id: string; name: string } | null;
  } | null;
}

export function ShiftInvitesClient({ riderId }: { riderId: string }) {
  const [invitations, setInvitations] = useState<ShiftInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const loadInvites = useCallback(async () => {
    try {
      const res = await fetch('/api/shifts?scope=rider');
      const data = (await res.json()) as {
        invitations?: ShiftInvitation[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Could not load shift offers. Try again.');
        return;
      }
      setError(null);
      setInvitations(data.invitations ?? []);
    } catch {
      setError('Could not load shift offers. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/shifts?scope=rider')
      .then(async (res) => {
        const data = (await res.json()) as {
          invitations?: ShiftInvitation[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Could not load shift offers. Try again.');
        } else {
          setError(null);
          setInvitations(data.invitations ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Could not load shift offers. Check your connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`rider-invites-${riderId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shift_responses',
          filter: `rider_id=eq.${riderId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            pushToast({
              title: 'New dark-store shift offer',
              description: 'Check the payout and tap Accept to lock your slot.',
              variant: 'info',
            });
          }
          void loadInvites();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [riderId, loadInvites, pushToast]);

  async function respond(shiftId: string, status: 'accepted' | 'declined') {
    setRespondingId(shiftId);
    try {
      const res = await fetch(`/api/shifts/${shiftId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({
          title: 'Could not update shift',
          description: data.error ?? 'Try again.',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: status === 'accepted' ? 'Shift confirmed' : 'Shift declined',
        description:
          status === 'accepted'
            ? 'Your slot is locked with the store.'
            : 'You remain available for other shifts in your zone.',
        variant: status === 'accepted' ? 'success' : 'info',
      });
      await loadInvites();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach the server. Try again.',
        variant: 'error',
      });
    } finally {
      setRespondingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-base font-bold text-[#1c1917]">Store shift offers</h1>
        <p className="text-xs text-[#57534e] mt-0.5">
          Fixed hourly pay for dark-store runs in your zone.
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={() => void loadInvites()} />}

      {loading ? (
        <FeedSkeleton rows={3} />
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No shift offers right now"
          description="Keep shift availability turned on in Profile so nearby dark stores can invite you."
        />
      ) : (
        <div className="space-y-3">
          {invitations.map((inv) => {
            if (!inv.shift) return null;
            const { shift } = inv;
            const isBusy = respondingId === shift.id;
            const hours = Math.max(
              1,
              Math.round(
                (new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime()) /
                  3600_000,
              ),
            );
            const totalPay = hours * shift.hourly_rate_inr;

            return (
              <article
                key={inv.id}
                className="rounded-xl bg-white border border-[#e2dfd7] p-4 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#c2410c] uppercase">
                      {shift.store?.brand ?? 'Dark store'}
                    </span>
                    <h2 className="font-display text-base font-bold text-[#1c1917] mt-0.5">
                      {shift.store?.name ?? 'Bengaluru Hub'}
                    </h2>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <span className="font-display text-xl font-extrabold text-[#1c1917]">
                      {formatInr(totalPay)}
                    </span>
                    <span className="block text-xs text-[#57534e]">
                      {formatInr(shift.hourly_rate_inr)}/hr · {hours}h
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#e2dfd7] space-y-1.5 text-xs text-[#57534e] tabular-nums">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {shift.zone?.name ?? 'Bengaluru'}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    {formatIstShiftWindow(shift.start_time, shift.end_time)}
                  </p>
                </div>

                {inv.status === 'invited' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void respond(shift.id, 'declined')}
                      className="min-h-[48px] rounded-lg border border-[#d6d3cd] bg-white text-[#1c1917] text-sm font-semibold hover:bg-[#f6f5f2] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Decline
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void respond(shift.id, 'accepted')}
                      className="min-h-[48px] rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      Accept shift
                    </button>
                  </div>
                ) : (
                  <div
                    className={`rounded-lg px-3.5 py-3 text-xs font-semibold text-center border ${
                      inv.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                        : 'bg-[#f6f5f2] text-[#57534e] border-[#e2dfd7]'
                    }`}
                  >
                    {inv.status === 'accepted' ? 'Confirmed for this shift' : 'Declined'}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
