'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { User, Zone } from '@/lib/types/database';
import type { ShiftKpis } from '@/lib/domain/shifts';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/ToastProvider';
import { StoreConsoleSkeleton } from '@/components/ui/Skeletons';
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
        setError(shiftsJson.error ?? ridersJson.error ?? 'Could not load store data. Try again.');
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
      setError('Could not load store data. Check your connection.');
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
          setError(
            shiftsJson.error ?? ridersJson.error ?? 'Could not load store data. Try again.',
          );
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
        if (active) setError('Could not load store data. Check your connection.');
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
              title: 'Rider accepted shift',
              description: 'Slot fill progress updated.',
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
          title: 'Could not send invites',
          description: data.error ?? 'Try again.',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title:
          (data.invitedCount ?? 0) > 0
            ? `Invited ${data.invitedCount} riders`
            : 'No new riders left to invite',
        description: data.message ?? 'Responses will appear here as riders accept.',
        variant: (data.invitedCount ?? 0) > 0 ? 'success' : 'info',
      });
      await loadDashboard(selectedZoneId);
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach the server. Try again.',
        variant: 'error',
      });
    } finally {
      setInvitingShiftId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#1c1917] tracking-tight">
            Shift dispatch
          </h1>
          <p className="text-xs text-[#57534e] mt-0.5">
            Track slot vacancies and invite available riders by zone.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-[#e2dfd7]">
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  if (z.id !== selectedZoneId) {
                    setLoading(true);
                    setSelectedZoneId(z.id);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  z.id === selectedZoneId
                    ? 'bg-[#1c1917] text-white'
                    : 'text-[#57534e] hover:text-[#1c1917]'
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadDashboard(selectedZoneId);
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-white border border-[#e2dfd7] text-[#57534e] hover:text-[#1c1917] cursor-pointer"
            aria-label="Refresh dashboard"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            void loadDashboard(selectedZoneId);
          }}
        />
      )}

      <StoreKpiCards kpis={kpis} />

      {loading ? (
        <StoreConsoleSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <ShiftProgressList
              shifts={shifts}
              selectedShiftId={selectedShiftId}
              onSelectShift={setSelectedShiftId}
              onInviteTopN={(shiftId, topN) => void handleInviteTopN(shiftId, topN)}
              invitingShiftId={invitingShiftId}
            />

            <RiderPoolTable
              riders={riders}
              selectedShiftId={selectedShiftId}
              onInviteTopN={(shiftId, topN) => void handleInviteTopN(shiftId, topN)}
              inviting={invitingShiftId !== null}
            />
          </div>

          <div className="lg:col-span-5">
            <CreateShiftForm
              zones={zones}
              selectedZoneId={selectedZoneId}
              onCreated={() => void loadDashboard(selectedZoneId)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
