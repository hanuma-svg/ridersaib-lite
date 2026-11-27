'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { User, Zone } from '@/lib/types/database';
import type { ShiftKpis } from '@/lib/domain/shifts';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/ToastProvider';
import { CardSkeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { StoreKpiCards } from '@/components/store/StoreKpiCards';
import { CreateShiftForm } from '@/components/store/CreateShiftForm';
import { ShiftProgressList, type StoreShiftItem } from '@/components/store/ShiftProgressList';
import { RiderPoolTable } from '@/components/store/RiderPoolTable';

export function StoreDashboardClient({
  zones,
  initialZoneId,
}: {
  zones: Zone[];
  initialZoneId: string;
}) {
  const [selectedZoneId, setSelectedZoneId] = useState(initialZoneId || zones[0]?.id || '');
  const [shifts, setShifts] = useState<StoreShiftItem[]>([]);
  const [kpis, setKpis] = useState<ShiftKpis>({
    activeShiftRequests: 0,
    totalSlots: 0,
    filledSlots: 0,
    unfilledSlots: 0,
    slotsFilledPct: 0,
    vacancyPct: 0,
    availableRidersInZone: 0,
  });
  const [riders, setRiders] = useState<User[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [invitingShiftId, setInvitingShiftId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  const loadDashboard = useCallback(async (zoneId: string) => {
    if (!zoneId) return;
    try {
      const [shiftsRes, ridersRes] = await Promise.all([
        fetch(`/api/shifts?zoneId=${encodeURIComponent(zoneId)}`),
        fetch(`/api/riders?zoneId=${encodeURIComponent(zoneId)}`),
      ]);

      const shiftsJson = (await shiftsRes.json()) as {
        shifts?: StoreShiftItem[];
        kpis?: ShiftKpis;
        error?: string;
      };
      const ridersJson = (await ridersRes.json()) as {
        riders?: User[];
        error?: string;
      };

      if (!shiftsRes.ok || !ridersRes.ok) {
        setError(shiftsJson.error ?? ridersJson.error ?? 'Failed to load store dashboard');
        return;
      }

      const nextShifts = shiftsJson.shifts ?? [];
      setError(null);
      setShifts(nextShifts);
      if (shiftsJson.kpis) {
        setKpis(shiftsJson.kpis);
      }
      setRiders(ridersJson.riders ?? []);
      setSelectedShiftId((prev) =>
        prev && nextShifts.some((s) => s.id === prev) ? prev : (nextShifts[0]?.id ?? null),
      );
    } catch {
      setError('Network error loading store dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!selectedZoneId) return;
    Promise.all([
      fetch(`/api/shifts?zoneId=${encodeURIComponent(selectedZoneId)}`),
      fetch(`/api/riders?zoneId=${encodeURIComponent(selectedZoneId)}`),
    ])
      .then(async ([shiftsRes, ridersRes]) => {
        const shiftsJson = (await shiftsRes.json()) as {
          shifts?: StoreShiftItem[];
          kpis?: ShiftKpis;
          error?: string;
        };
        const ridersJson = (await ridersRes.json()) as {
          riders?: User[];
          error?: string;
        };
        if (!active) return;
        if (!shiftsRes.ok || !ridersRes.ok) {
          setError(shiftsJson.error ?? ridersJson.error ?? 'Failed to load store dashboard');
          return;
        }
        const nextShifts = shiftsJson.shifts ?? [];
        setError(null);
        setShifts(nextShifts);
        if (shiftsJson.kpis) {
          setKpis(shiftsJson.kpis);
        }
        setRiders(ridersJson.riders ?? []);
        setSelectedShiftId((prev) =>
          prev && nextShifts.some((s) => s.id === prev) ? prev : (nextShifts[0]?.id ?? null),
        );
      })
      .catch(() => {
        if (active) setError('Network error loading store dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedZoneId]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !selectedZoneId) return;

    const channel = supabase
      .channel(`store-dashboard-${selectedZoneId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shift_responses' },
        (payload) => {
          const next = payload.new as { status?: string } | null;
          if (payload.eventType === 'UPDATE' && next?.status === 'accepted') {
            pushToast({
              title: 'Rider accepted shift!',
              description: 'Fill-rate progress updated live.',
              variant: 'success',
            });
          }
          void loadDashboard(selectedZoneId);
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shift_requests' },
        () => {
          void loadDashboard(selectedZoneId);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [selectedZoneId, loadDashboard, pushToast]);

  async function handleInviteTopN(shiftId: string, topN: number) {
    setInvitingShiftId(shiftId);
    try {
      const res = await fetch(`/api/shifts/${shiftId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topN }),
      });
      const data = (await res.json()) as {
        invitedCount?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        pushToast({
          title: 'Invite failed',
          description: data.error ?? 'Could not invite riders',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title:
          (data.invitedCount ?? 0) > 0
            ? `Invited ${data.invitedCount} top riders!`
            : 'No new riders to invite',
        description: data.message ?? 'Waiting for rider acceptances in real time.',
        variant: (data.invitedCount ?? 0) > 0 ? 'success' : 'info',
      });
      await loadDashboard(selectedZoneId);
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not send shift invitations',
        variant: 'error',
      });
    } finally {
      setInvitingShiftId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Zone Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            Dark Store Shift Dispatch
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor slot vacancies and fill surge shifts from zone-ready riders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZoneId(z.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  z.id === selectedZoneId
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(selectedZoneId)}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-950"
            aria-label="Refresh dashboard"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => void loadDashboard(selectedZoneId)} />}

      <StoreKpiCards kpis={kpis} />

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <CardSkeleton rows={4} />
          </div>
          <div className="lg:col-span-5">
            <CardSkeleton rows={5} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <CreateShiftForm
              zones={zones}
              selectedZoneId={selectedZoneId}
              onCreated={() => void loadDashboard(selectedZoneId)}
            />

            <ShiftProgressList
              shifts={shifts}
              selectedShiftId={selectedShiftId}
              onSelectShift={setSelectedShiftId}
              onInviteTopN={(shiftId, topN) => void handleInviteTopN(shiftId, topN)}
              invitingShiftId={invitingShiftId}
            />
          </div>

          <div className="lg:col-span-5">
            <RiderPoolTable
              riders={riders}
              selectedShiftId={selectedShiftId}
              onInviteTopN={(shiftId, topN) => void handleInviteTopN(shiftId, topN)}
              inviting={invitingShiftId !== null}
            />
          </div>
        </div>
      )}
    </div>
  );
}
