'use client';

import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Briefcase, Check, X, Clock, MapPin, Loader2 } from 'lucide-react';
import type { ShiftResponseStatus } from '@/lib/types/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/ToastProvider';
import { CardSkeleton } from '@/components/ui/Skeletons';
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
        setError(data.error ?? 'Failed to load shift invitations');
        return;
      }
      setError(null);
      setInvitations(data.invitations ?? []);
    } catch {
      setError('Network error loading shift invitations');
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
          setError(data.error ?? 'Failed to load shift invitations');
        } else {
          setError(null);
          setInvitations(data.invitations ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Network error loading shift invitations');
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
              title: 'New dark store shift invite!',
              description: 'Check hourly payout & tap Accept to lock your slot.',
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
          description: data.error ?? 'Please retry',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: status === 'accepted' ? 'Shift Accepted!' : 'Shift Declined',
        description:
          status === 'accepted'
            ? 'Store manager dashboard updated in real time.'
            : 'You will stay in the open zone pool.',
        variant: status === 'accepted' ? 'success' : 'info',
      });
      await loadInvites();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach server',
        variant: 'error',
      });
    } finally {
      setRespondingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-bold text-slate-950 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-orange-600" />
          Dark Store Shift Invitations
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Guaranteed hourly payouts from quick-commerce hubs near you
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={() => void loadInvites()} />}

      {loading ? (
        <CardSkeleton rows={3} />
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No shift invitations yet"
          description="Keep your availability toggled ON in Profile to receive invites from dark stores in your zone."
        />
      ) : (
        <div className="space-y-3">
          {invitations.map((inv) => {
            if (!inv.shift) return null;
            const { shift } = inv;
            const isBusy = respondingId === shift.id;

            return (
              <div
                key={inv.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 text-orange-400">
                      {shift.store?.brand ?? 'Dark Store'}
                    </span>
                    <h2 className="text-sm font-bold text-slate-950 mt-1">
                      {shift.store?.name ?? 'Bengaluru Hub'}
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-emerald-700">
                      ₹{shift.hourly_rate_inr}
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-500">/ hour</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {shift.zone?.name ?? 'Bengaluru'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {format(new Date(shift.start_time), 'd MMM, h:mm a')} –{' '}
                    {format(new Date(shift.end_time), 'h:mm a')}
                  </span>
                </div>

                {inv.status === 'invited' ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void respond(shift.id, 'declined')}
                      className="py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Decline
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void respond(shift.id, 'accepted')}
                      className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      Accept Shift
                    </button>
                  </div>
                ) : (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-bold text-center ${
                      inv.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {inv.status === 'accepted' ? 'Confirmed — You accepted this shift' : 'Declined'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
