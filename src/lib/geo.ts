import { useCallback, useEffect, useState } from 'react';
import type { LatLng } from './types';
import { CITIES } from '../data/stations';

export function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function fmtDistance(m?: number | null): string {
  if (m == null) return '—';
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

/** Walking minutes at ~4.5 km/h, slower with luggage. */
export function walkMinutes(m: number, luggage = false): number {
  return Math.max(1, Math.round(m / (luggage ? 60 : 75)));
}

export function isInJapan(p: LatLng): boolean {
  return p.lat > 24 && p.lat < 46 && p.lng > 122 && p.lng < 146;
}

export function nearestCity(p: LatLng): { name: string; ja: string; distanceM: number } | null {
  let best: { name: string; ja: string; distanceM: number } | null = null;
  for (const c of CITIES) {
    const d = haversineM(p, c.coord);
    if (!best || d < best.distanceM) best = { name: c.name, ja: c.ja, distanceM: d };
  }
  return best;
}

/**
 * Extract coordinates or a query from a pasted Google Maps link.
 * Handles @lat,lng / ?q=lat,lng / ?q=Name / /place/Name / ll= / destination=.
 * Short links (maps.app.goo.gl) can't be expanded offline; returns {shortLink:true}.
 */
export function parseMapsLink(input: string): { coord?: LatLng; query?: string; shortLink?: boolean } | null {
  const s = input.trim();
  if (!/^https?:\/\//i.test(s) || !/(google\.[a-z.]+\/maps|maps\.google|goo\.gl|maps\.app)/i.test(s)) return null;
  if (/goo\.gl|maps\.app/i.test(s)) return { shortLink: true };
  const at = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (at) return { coord: { lat: +at[1], lng: +at[2] }, query: placeFromPath(s) };
  const d3 = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (d3) return { coord: { lat: +d3[1], lng: +d3[2] }, query: placeFromPath(s) };
  try {
    const u = new URL(s);
    for (const k of ['q', 'query', 'destination', 'daddr', 'll']) {
      const v = u.searchParams.get(k);
      if (!v) continue;
      const m = v.match(/^(-?\d+\.\d+),\s*(-?\d+\.\d+)$/);
      if (m) return { coord: { lat: +m[1], lng: +m[2] } };
      return { query: v };
    }
  } catch {
    /* ignore */
  }
  const p = placeFromPath(s);
  return p ? { query: p } : null;
}

function placeFromPath(s: string): string | undefined {
  const m = s.match(/\/place\/([^/@?]+)/);
  return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : undefined;
}

export function googleMapsDirectionsUrl(dest: { name?: string; coord?: LatLng }, mode: 'transit' | 'walking' | 'driving' = 'transit', origin?: LatLng) {
  const d = dest.coord ? `${dest.coord.lat},${dest.coord.lng}` : dest.name ?? '';
  const o = origin ? `&origin=${origin.lat},${origin.lng}` : '';
  return `https://www.google.com/maps/dir/?api=1${o}&destination=${encodeURIComponent(d)}&travelmode=${mode}`;
}

export function googleMapsSearchUrl(q: string, near?: LatLng) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}${near ? `&center=${near.lat},${near.lng}` : ''}`;
}

export type LocState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'ok'; coord: LatLng; accuracy: number; at: number }
  | { status: 'denied' }
  | { status: 'unavailable'; message: string };

let shared: LocState = { status: 'idle' };
const subs = new Set<(s: LocState) => void>();
function setShared(s: LocState) {
  shared = s;
  subs.forEach((f) => f(s));
  if (s.status === 'ok') {
    try {
      localStorage.setItem('js:lastLoc', JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }
}

export function lastKnownLocation(): (LocState & { status: 'ok' }) | null {
  try {
    const raw = localStorage.getItem('js:lastLoc');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Location is requested only when `request()` is called (never on page load). */
export function useLocation() {
  const [state, setState] = useState<LocState>(shared);
  useEffect(() => {
    subs.add(setState);
    return () => void subs.delete(setState);
  }, []);
  const request = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setShared({ status: 'unavailable', message: 'This device does not support location.' });
      return;
    }
    setShared({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (p) => setShared({ status: 'ok', coord: { lat: p.coords.latitude, lng: p.coords.longitude }, accuracy: p.coords.accuracy, at: Date.now() }),
      (e) =>
        setShared(
          e.code === e.PERMISSION_DENIED
            ? { status: 'denied' }
            : { status: 'unavailable', message: e.code === e.TIMEOUT ? 'Location timed out. Try again near a window or outside.' : 'Location is unavailable right now.' },
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }, []);
  return { state, request };
}
