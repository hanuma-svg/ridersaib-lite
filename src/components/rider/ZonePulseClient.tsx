'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Radio, Briefcase, RefreshCw } from 'lucide-react';
import type { Zone } from '@/lib/types/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/ToastProvider';
import { CardSkeleton, MapSkeleton } from '@/components/ui/Skeletons';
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
        setError(restJson.error ?? repJson.error ?? 'Failed to fetch zone pulse');
        return;
      }
      setError(null);
      setRestaurants(restJson.restaurants ?? []);
      setReports(repJson.reports ?? []);
    } catch {
      setError('Unable to load live zone pulse');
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
          setError(restJson.error ?? repJson.error ?? 'Failed to fetch zone pulse');
        } else {
          setError(null);
          setRestaurants(restJson.restaurants ?? []);
          setReports(repJson.reports ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load live zone pulse');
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
                ? `Live wait report: ${newRow.value_minutes ?? '?'}m`
                : newRow.type === 'traffic'
                  ? 'Live traffic alert'
                  : 'High demand alert',
            description: newRow.note || 'New update in your zone',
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
      <ErrorState message="No Bengaluru zones seeded yet. Run database migration & npm run seed." />
    );
  }

  return (
    <div className="space-y-4">
      {/* Pending shift invite alert */}
      {pendingInvites > 0 && (
        <Link
          href="/rider/shifts"
          className="flex items-center justify-between gap-3 rounded-2xl bg-orange-600 text-white px-4 py-3 shadow-md shadow-orange-600/20 hover:bg-orange-700 transition"
        >
          <div className="flex items-center gap-2.5">
            <Briefcase className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-xs font-bold">
                {pendingInvites} Store Shift Invitation{pendingInvites > 1 ? 's' : ''} Waiting
              </p>
              <p className="text-[11px] text-orange-100">Tap to review hourly rate &amp; accept</p>
            </div>
          </div>
          <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-lg">View</span>
        </Link>
      )}

      {/* Zone Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {zones.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setSelectedZoneId(z.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                z.id === selectedZoneId
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {z.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void fetchZoneData(selectedZoneId)}
          className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shrink-0"
          aria-label="Refresh zone pulse"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <ErrorState message={error} onRetry={() => void fetchZoneData(selectedZoneId)} />
      )}

      {loading ? (
        <>
          <MapSkeleton />
          <CardSkeleton rows={3} />
        </>
      ) : (
        <>
          <ZonePulseMap zone={selectedZone} restaurants={restaurants} />

          <div className="flex items-center justify-between pt-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
              Live Zone Feed
            </h2>
            <span className="text-[11px] text-slate-500 font-medium">
              {reports.length} recent updates
            </span>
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
