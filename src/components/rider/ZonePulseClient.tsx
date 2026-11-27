'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Briefcase, RefreshCw, ChevronRight } from 'lucide-react';
import type { Zone } from '@/lib/types/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/ToastProvider';
import { FeedSkeleton, MapSkeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import type { RestaurantWithWait } from '@/components/rider/ZonePulseMap';
import { ZoneReportSheet } from '@/components/rider/ZoneReportSheet';
import { LiveReportsFeed, type FeedReportItem } from '@/components/rider/LiveReportsFeed';

const ZonePulseMap = dynamic(
  () => import('@/components/rider/ZonePulseMap').then((mod) => mod.ZonePulseMap),
  { ssr: false, loading: () => <MapSkeleton /> },
);

export function ZonePulseClient({
  zones,
  initialZoneId,
  pendingInvites,
}: {
  zones: Zone[];
  initialZoneId: string;
  pendingInvites: number;
}) {
  const [selectedZoneId, setSelectedZoneId] = useState(initialZoneId || zones[0]?.id || '');
  const [restaurants, setRestaurants] = useState<RestaurantWithWait[]>([]);
  const [reports, setReports] = useState<FeedReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0];

  const fetchZoneData = useCallback(async (zoneId: string) => {
    if (!zoneId) return;
    try {
      const [restRes, repRes] = await Promise.all([
        fetch(`/api/restaurants?zoneId=${encodeURIComponent(zoneId)}`),
        fetch(`/api/reports?zoneId=${encodeURIComponent(zoneId)}&limit=25`),
      ]);
      const restJson = (await restRes.json()) as {
        restaurants?: RestaurantWithWait[];
        error?: string;
      };
      const repJson = (await repRes.json()) as {
        reports?: FeedReportItem[];
        error?: string;
      };
      if (!restRes.ok || !repRes.ok) {
        setError(restJson.error ?? repJson.error ?? 'Could not load zone reports. Try again.');
        return;
      }
      setError(null);
      setRestaurants(restJson.restaurants ?? []);
      setReports(repJson.reports ?? []);
    } catch {
      setError('Could not load zone reports. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!selectedZoneId) return;
    Promise.all([
      fetch(`/api/restaurants?zoneId=${encodeURIComponent(selectedZoneId)}`),
      fetch(`/api/reports?zoneId=${encodeURIComponent(selectedZoneId)}&limit=25`),
    ])
      .then(async ([restRes, repRes]) => {
        const restJson = (await restRes.json()) as {
          restaurants?: RestaurantWithWait[];
          error?: string;
        };
        const repJson = (await repRes.json()) as {
          reports?: FeedReportItem[];
          error?: string;
        };
        if (!active) return;
        if (!restRes.ok || !repRes.ok) {
          setError(restJson.error ?? repJson.error ?? 'Could not load zone reports. Try again.');
        } else {
          setError(null);
          setRestaurants(restJson.restaurants ?? []);
          setReports(repJson.reports ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Could not load zone reports. Check your connection.');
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
    if (!supabase || !selectedZoneId) {
      return;
    }

    const channel = supabase
      .channel(`zone-reports-${selectedZoneId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'zone_reports',
          filter: `zone_id=eq.${selectedZoneId}`,
        },
        (payload) => {
          const newRow = payload.new as {
            type?: string;
            value_minutes?: number | null;
            note?: string;
          };
          pushToast({
            title:
              newRow.type === 'wait_time'
                ? `Wait report: ${newRow.value_minutes ?? '?'} min`
                : newRow.type === 'traffic'
                  ? 'Traffic update'
                  : 'Demand update',
            description: newRow.note || 'New update in your zone.',
            variant: newRow.type === 'traffic' ? 'warning' : 'info',
          });
          void fetchZoneData(selectedZoneId);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [selectedZoneId, fetchZoneData, pushToast]);

  if (!selectedZone) {
    return (
      <ErrorState message="No Bengaluru zones found. Run database migrations and seed data." />
    );
  }

  return (
    <div className="space-y-4">
      {pendingInvites > 0 && (
        <Link
          href="/rider/shifts"
          className="min-h-[48px] flex items-center justify-between gap-3 rounded-xl bg-[#c2410c] text-white px-4 py-2.5 hover:bg-[#9a3412] transition"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold tabular-nums">
            <Briefcase className="w-4 h-4 shrink-0" />
            <span>
              {pendingInvites} store shift offer{pendingInvites > 1 ? 's' : ''} waiting
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold">
            Review <ChevronRight className="w-4 h-4" />
          </span>
        </Link>
      )}

      {/* Zone selector fits cleanly without horizontal scrollbar on 360px+ */}
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-3 gap-1.5">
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
              className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold truncate transition cursor-pointer ${
                z.id === selectedZoneId
                  ? 'bg-[#1c1917] text-white'
                  : 'bg-white text-[#57534e] border border-[#e2dfd7] hover:text-[#1c1917]'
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
            void fetchZoneData(selectedZoneId);
          }}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-white border border-[#e2dfd7] text-[#57534e] hover:text-[#1c1917] shrink-0 cursor-pointer"
          aria-label="Refresh zone pulse"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            void fetchZoneData(selectedZoneId);
          }}
        />
      )}

      {loading ? (
        <>
          <MapSkeleton />
          <FeedSkeleton rows={4} />
        </>
      ) : (
        <>
          <ZonePulseMap zone={selectedZone} restaurants={restaurants} />

          <div className="flex items-center justify-between pt-1">
            <h1 className="font-display text-sm font-bold text-[#1c1917]">Zone feed</h1>
            <span className="text-xs text-[#57534e] tabular-nums">{reports.length} recent</span>
          </div>

          <LiveReportsFeed reports={reports} />
        </>
      )}

      <ZoneReportSheet
        zoneId={selectedZone.id}
        restaurants={restaurants}
        onSubmitted={() => void fetchZoneData(selectedZone.id)}
      />
    </div>
  );
}
