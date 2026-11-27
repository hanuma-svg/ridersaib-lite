'use client';

import { formatDistanceToNow } from 'date-fns';
import { Clock, Car, Flame, MessageSquare, Radio } from 'lucide-react';
import type { ReportType } from '@/lib/types/database';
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

export function LiveReportsFeed({ reports }: { reports: FeedReportItem[] }) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={Radio}
        title="No live reports yet"
        description="Tap Report Pulse to share wait times, traffic, or surge demand with nearby riders."
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {reports.map((rep) => {
        const restName = getRelName(rep.restaurant);
        const riderName = getRelName(rep.rider) ?? 'Rider';

        const badge =
          rep.type === 'wait_time'
            ? {
                icon: Clock,
                label: `${rep.value_minutes ?? 0}m wait`,
                cls:
                  (rep.value_minutes ?? 0) >= 20
                    ? 'bg-rose-100 text-rose-800'
                    : (rep.value_minutes ?? 0) >= 10
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800',
              }
            : rep.type === 'traffic'
              ? { icon: Car, label: 'Traffic', cls: 'bg-slate-200 text-slate-800' }
              : rep.type === 'high_demand'
                ? { icon: Flame, label: 'High Demand', cls: 'bg-orange-100 text-orange-800' }
                : { icon: MessageSquare, label: 'Update', cls: 'bg-slate-100 text-slate-700' };

        const Icon = badge.icon;

        return (
          <div
            key={rep.id}
            className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-xs flex items-start gap-3"
          >
            <div className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 ${badge.cls}`}>
              <Icon className="w-3.5 h-3.5" />
              {badge.label}
            </div>
            <div className="flex-1 min-w-0">
              {restName && (
                <p className="text-xs font-bold text-slate-900 truncate">{restName}</p>
              )}
              <p className="text-xs text-slate-700 leading-snug">{rep.note || 'Zone update'}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                by {riderName} · {formatDistanceToNow(new Date(rep.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
