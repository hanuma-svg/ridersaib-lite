'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Restaurant, Zone } from '@/lib/types/database';
import type { RestaurantWaitStats } from '@/lib/domain/wait';

export interface RestaurantWithWait extends Restaurant {
  waitStats: RestaurantWaitStats;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 14, { animate: true });
  }, [lat, lng, map]);
  return null;
}

const COLOR_MAP = {
  green: { fill: '#10b981', stroke: '#047857', label: 'Fast (<10m)' },
  amber: { fill: '#f59e0b', stroke: '#b45309', label: 'Moderate (10-19m)' },
  red: { fill: '#ef4444', stroke: '#b91c1c', label: 'Slow (20+m)' },
  unknown: { fill: '#64748b', stroke: '#334155', label: 'No recent reports' },
} as const;

export function ZonePulseMap({
  zone,
  restaurants,
}: {
  zone: Zone;
  restaurants: RestaurantWithWait[];
}) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-200">
      <div className="h-72 sm:h-80 w-full">
        <MapContainer
          center={[zone.lat, zone.lng]}
          zoom={14}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <RecenterMap lat={zone.lat} lng={zone.lng} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {restaurants.map((rest) => {
            const palette = COLOR_MAP[rest.waitStats.status];
            return (
              <CircleMarker
                key={rest.id}
                center={[rest.lat, rest.lng]}
                radius={10}
                pathOptions={{
                  color: '#ffffff',
                  weight: 2,
                  fillColor: palette.fill,
                  fillOpacity: 0.92,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[150px]">
                    <p className="font-bold text-slate-900">{rest.name}</p>
                    <p className="text-slate-600">
                      60m Avg Wait:{' '}
                      <strong className="text-slate-900">
                        {rest.waitStats.avgWaitMinutes !== null
                          ? `${rest.waitStats.avgWaitMinutes} min`
                          : 'No reports'}
                      </strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {palette.label} · {rest.waitStats.reportCount} report(s)
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="bg-white/95 backdrop-blur px-3 py-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-600">
        <span className="font-semibold text-slate-800">{zone.name} · Last 60m</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> &lt;10m
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> 10-19m
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> 20+m
          </span>
        </div>
      </div>
    </div>
  );
}
