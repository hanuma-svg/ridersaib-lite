'use client';

import { Clock, Car, Flame, MessageSquare, Radio } from 'lucide-react';
import type { ReportType } from '@/lib/types/database';
import { formatIstTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';

export interface FeedReportItem {
  id: string;
  zone_id: string;
  restaurant_id: string | null;
  type: ReportType;
  value_minutes: number | null;
  note: string;
  created_at: string;
  rider?: { name: string } | { name: string }[] | null;
  restaurant?: { name: string } | { name: string }[] | null;
}

function getRelName(rel?: { name: string } | { name: string }[] | null): string | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0]?.name ?? null) : rel.name;
}

function cleanNote(note: string, restName: string | null): string {
  const trimmed = note.trim();
  if (!trimmed) return 'Zone update posted.';
  if (restName && trimmed.toLowerCase().startsWith(restName.toLowerCase())) {
    const stripped = trimmed.slice(restName.length).replace(/^[:\s-]+/, '').trim();
    return stripped || trimmed;
  }
  return trimmed;
}

export function LiveReportsFeed({ reports }: { reports: FeedReportItem[] }) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={Radio}
        title="No reports in this zone yet"
        description="Tap Report wait or traffic below to post the first update for nearby riders."
      />
    );
  }

  return (
    <div className="rounded-xl bg-white border border-[#e2dfd7] divide-y divide-[#e2dfd7]">
      {reports.map((rep, idx) => {
        const restName = getRelName(rep.restaurant);
        const riderName = getRelName(rep.rider) ?? 'Rider';
        const displayNote = cleanNote(rep.note, restName);

        const badge =
          rep.type === 'wait_time'
            ? {
                icon: Clock,
                label: `${rep.value_minutes ?? 0} min`,
                cls:
                  (rep.value_minutes ?? 0) >= 20
                    ? 'bg-rose-50 text-rose-900 border-rose-200'
                    : (rep.value_minutes ?? 0) >= 10
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200',
              }
            : rep.type === 'traffic'
              ? {
                  icon: Car,
                  label: 'Traffic',
                  cls: 'bg-stone-100 text-[#1c1917] border-[#e2dfd7]',
                }
              : rep.type === 'high_demand'
                ? {
                    icon: Flame,
                    label: 'Surge',
                    cls: 'bg-amber-50 text-amber-950 border-amber-200',
                  }
                : {
                    icon: MessageSquare,
                    label: 'Note',
                    cls: 'bg-stone-100 text-[#57534e] border-[#e2dfd7]',
                  };

        const Icon = badge.icon;

        return (
          <div
            key={rep.id}
            className={`p-3.5 flex items-start justify-between gap-3 ${idx === 0 ? 'animate-report-in' : ''}`}
          >
            <div className="flex-1 min-w-0">
              {restName && (
                <p className="text-sm font-semibold text-[#1c1917] leading-snug">{restName}</p>
              )}
              <p className={`text-xs leading-relaxed ${restName ? 'text-[#57534e] mt-0.5' : 'text-[#1c1917] font-medium'}`}>
                {displayNote}
              </p>
              <p className="text-[11px] text-[#57534e] mt-1 tabular-nums">
                {riderName} · {formatIstTime(rep.created_at)}
              </p>
            </div>

            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold tabular-nums inline-flex items-center gap-1 shrink-0 ${badge.cls}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {badge.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
