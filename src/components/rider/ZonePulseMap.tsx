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
  green: { fill: '#15803d', label: 'Under 10 min' },
  amber: { fill: '#d97706', label: '10 to 19 min' },
  red: { fill: '#dc2626', label: '20+ min' },
  unknown: { fill: '#78716c', label: 'No recent report' },
} as const;

export function ZonePulseMap({
  zone,
  restaurants,
}: {
  zone: Zone;
  restaurants: RestaurantWithWait[];
}) {
  return (
    <div className="rounded-xl overflow-hidden border border-[#e2dfd7] bg-white">
      <div className="h-72 sm:h-80 w-full bg-stone-200">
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
                  fillOpacity: 0.94,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[160px] text-[#1c1917]">
                    <p className="font-bold">{rest.name}</p>
                    <p className="text-[#57534e] tabular-nums">
                      60 min avg:{' '}
                      <strong className="text-[#1c1917]">
                        {rest.waitStats.avgWaitMinutes !== null
                          ? `${rest.waitStats.avgWaitMinutes} min`
                          : 'No reports'}
                      </strong>
                    </p>
                    <p className="text-[11px] text-[#57534e] tabular-nums">
                      {palette.label} ({rest.waitStats.reportCount})
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <div className="px-3.5 py-2.5 border-t border-[#e2dfd7] flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534e] tabular-nums">
        <span className="font-semibold text-[#1c1917]">{zone.name} · Last 60 min</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803d]" /> &lt;10m
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d97706]" /> 10-19m
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626]" /> 20+m
          </span>
        </div>
      </div>
    </div>
  );
}
