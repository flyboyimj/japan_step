import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { LatLng } from '../lib/types';

// Simple coloured pin icons (avoid bundler issues with Leaflet's default PNGs).
const pin = (color: string, label = '') =>
  L.divIcon({
    className: '',
    html: `<div style="background:${color};width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);color:#fff;font:700 11px system-ui">${label}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  });

export interface MapMarker {
  id: string;
  coord: LatLng;
  label: string;
  color?: string;
  short?: string;
  onClick?: () => void;
}

function Fit({ points }: { points: LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40] });
  }, [map, JSON.stringify(points)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapView({ markers, me, path, height = 320, dashed = true }: { markers: MapMarker[]; me?: LatLng; path?: LatLng[]; height?: number; dashed?: boolean }) {
  const [tileErr, setTileErr] = useState(0);
  const pts = [...markers.map((m) => m.coord), ...(me ? [me] : [])];
  const center = pts[0] ?? { lat: 35.6812, lng: 139.7671 };
  return (
    <div className="relative">
      <MapContainer center={[center.lat, center.lng]} zoom={14} style={{ height, width: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileErr((n) => n + 1) }}
        />
        <Fit points={pts} />
        {path && path.length > 1 && <Polyline positions={path.map((p) => [p.lat, p.lng])} pathOptions={{ color: '#BC002D', weight: 5, opacity: 0.8, dashArray: dashed ? '8 8' : undefined }} />}
        {me && <CircleMarker center={[me.lat, me.lng]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }} />}
        {markers.map((m) => (
          <Marker key={m.id} position={[m.coord.lat, m.coord.lng]} icon={pin(m.color ?? '#BC002D', m.short)} eventHandlers={m.onClick ? { click: m.onClick } : undefined}>
            <Popup>{m.label}</Popup>
          </Marker>
        ))}
      </MapContainer>
      {tileErr > 3 && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-[500] rounded-lg bg-black/70 px-2 py-1 text-center text-xs text-white">
          Map tiles unavailable (offline or blocked). Only previously viewed areas are cached.
        </div>
      )}
    </div>
  );
}
