// Client for the JapanStep backend (server/index.ts). All third-party API
// keys live on the server; the browser only ever talks to /api/*.
// Every call fails soft: if the server or a provider is unavailable the UI
// falls back to clearly-labelled reference/demo data.
import type { JourneyOption, LatLng, Place } from './types';

export interface ApiStatus {
  online: boolean; // server reachable
  transit: boolean; // NAVITIME configured
  places: boolean; // Google Places configured
  geocode: boolean;
  routes: boolean; // Google Routes (walk/drive)
  translate: boolean;
  ai: boolean; // Claude configured
  vision: boolean;
  fx: boolean;
  checkedAt: number;
}

const OFFLINE: ApiStatus = { online: false, transit: false, places: false, geocode: false, routes: false, translate: false, ai: false, vision: false, fx: false, checkedAt: 0 };

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
const STATIC_BUILD = import.meta.env.MODE === 'static';

async function req<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  if (STATIC_BUILD && !BASE) throw new ApiError('No backend in this preview build', 0);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), init?.timeoutMs ?? 20000);
  try {
    const res = await fetch(BASE + path, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      let msg = res.statusText;
      try {
        msg = (await res.json()).error ?? msg;
      } catch {
        /* ignore */
      }
      throw new ApiError(msg, res.status);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(navigator.onLine ? 'Service unreachable' : 'You are offline', 0);
  } finally {
    clearTimeout(t);
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

let statusCache: ApiStatus | null = null;
let inflight: Promise<ApiStatus> | null = null;
const listeners = new Set<(s: ApiStatus) => void>();
export function onStatus(fn: (s: ApiStatus) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/**
 * The server can be asleep (free hosting) and take up to a minute to wake, while
 * the installed app opens instantly from its cache. So: wait up to 75 s for the
 * first answer, share one request between callers, and never cache a failure
 * for long while the phone is online.
 */
export async function getStatus(force = false): Promise<ApiStatus> {
  const age = statusCache ? Date.now() - statusCache.checkedAt : Infinity;
  const fresh = statusCache && (statusCache.online ? age < 60000 : age < 5000 || !navigator.onLine);
  if (fresh && !force) return statusCache!;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const s = await req<Omit<ApiStatus, 'online' | 'checkedAt'>>('/api/status', { timeoutMs: navigator.onLine ? 75000 : 3000 });
      statusCache = { ...s, online: true, checkedAt: Date.now() };
    } catch {
      statusCache = { ...OFFLINE, checkedAt: Date.now() };
    }
    inflight = null;
    listeners.forEach((fn) => fn(statusCache!));
    return statusCache;
  })();
  return inflight;
}

export const api = {
  geocode: (q: string, near?: LatLng) =>
    req<{ results: { name: string; address: string; coord: LatLng }[] }>('/api/geocode', { method: 'POST', body: JSON.stringify({ q, near }) }),

  places: (category: string, near: LatLng, query?: string, rank?: 'popular') =>
    req<{ places: Place[] }>('/api/places', { method: 'POST', body: JSON.stringify({ category, near, query, rank }) }),

  transit: (from: LatLng, to: LatLng, opts: { fromName: string; toName: string; order?: string }) =>
    req<{ options: JourneyOption[] }>('/api/transit', { method: 'POST', body: JSON.stringify({ from, to, ...opts }), timeoutMs: 25000 }),

  walkDrive: (from: LatLng, to: LatLng, mode: 'WALK' | 'DRIVE') =>
    req<{ durationMin: number; distanceM: number; steps: { text: string; distanceM: number }[]; path?: LatLng[] }>('/api/route', {
      method: 'POST',
      body: JSON.stringify({ from, to, mode }),
    }),

  platforms: (queries: { station: string; line: string; towards: string }[]) =>
    req<{ platforms: (string | null)[] }>('/api/platforms', { method: 'POST', body: JSON.stringify({ queries }), timeoutMs: 90000 }),

  translate: (text: string, target: 'ja' | 'en') =>
    req<{ text: string; romaji?: string; provider: string }>('/api/translate', { method: 'POST', body: JSON.stringify({ text, target }) }),

  chat: (messages: { role: 'user' | 'assistant'; content: string }[], context: Record<string, unknown>) =>
    req<{ reply: string }>('/api/chat', { method: 'POST', body: JSON.stringify({ messages, context }), timeoutMs: 60000 }),

  vision: (imageBase64: string, mediaType: string, mode: 'sign' | 'menu' | 'general') =>
    req<{ original: string; translation: string; notes?: string; items?: { ja: string; en: string; price?: string; note?: string }[] }>('/api/vision', {
      method: 'POST',
      body: JSON.stringify({ image: imageBase64, mediaType, mode }),
      timeoutMs: 60000,
    }),

  fx: () => req<{ rate: number; date: string; source: string }>('/api/fx', { timeoutMs: 8000 }),
};
