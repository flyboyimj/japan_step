// NAVITIME "Route (totalnavi)" transit search → JapanStep journey steps.
//
// Google's Directions/Routes APIs do not return train routes in Japan
// (Japanese transit partners are excluded), so NAVITIME — a Japanese routing
// provider — is used for live train/subway/Shinkansen routing.
//
// Two ways to connect:
//   1. RapidAPI marketplace: set RAPIDAPI_KEY (subscribe to "NAVITIME Route(totalnavi)").
//      Marketplace results are in Japanese only.
//   2. Direct NAVITIME contract: set NAVITIME_BASE_URL=https://{HOST}/{CID}/v1
//      (supports lang=en with the multilingual option).
//
// The response parser is defensive: every field that NAVITIME returns is
// marked verified; anything missing is left null and shown as "Not verified".
import type { JourneyOption, JourneyStep, LineRef, Maybe, StationRef } from '../src/lib/types';

type Pt = {
  type: 'point';
  name?: string;
  coord?: { lat: number; lon: number };
  numbering?: { departure?: { symbol?: string; number?: string }[] | { symbol?: string; number?: string }; arrival?: { symbol?: string; number?: string }[] | { symbol?: string; number?: string } };
  start_platform?: string;
  goal_platform?: string;
  gateway?: string;
  node_types?: string[];
};
type Mv = {
  type: 'move';
  move?: string; // walk, local_train, rapid_train, superexpress_train, bus, ...
  from_time?: string;
  to_time?: string;
  time?: number;
  distance?: number;
  line_name?: string;
  transport?: {
    name?: string;
    color?: string;
    getoff?: string;
    type?: string;
    company?: { name?: string };
    links?: { direction?: string; destination?: { name?: string }; from?: { name?: string }; to?: { name?: string } }[];
    fare?: Record<string, number>;
  };
  stop_count?: number;
};
type Item = {
  summary?: { move?: { time?: number; transit_count?: number; walk_distance?: number; fare?: Record<string, number>; from_time?: string; to_time?: string } };
  sections?: (Pt | Mv)[];
};

const V = <T,>(v: T | undefined | null, note?: string): Maybe<NonNullable<T>> =>
  v == null || v === '' ? { value: null, verified: false, note } : { value: v as NonNullable<T>, verified: true };

const hhmm = (iso?: string) => (iso ? iso.slice(11, 16) : undefined);

function nowJst() {
  const d = new Date(Date.now() + 9 * 3600_000);
  return d.toISOString().slice(0, 19);
}

function code(n: Pt['numbering'], which: 'departure' | 'arrival') {
  const x = n?.[which];
  const one = Array.isArray(x) ? x[0] : x;
  return one?.symbol || one?.number ? `${one?.symbol ?? ''}${one?.number ?? ''}` : undefined;
}

// NAVITIME gives a bare up/down (上り/下り) when it has no destination name.
function dirWord(d?: string): string | undefined {
  if (!d) return undefined;
  if (/^(up|上り)$/i.test(d)) return 'the "up" (inbound) direction';
  if (/^(down|下り)$/i.test(d)) return 'the "down" (outbound) direction';
  return d;
}

// Car position for the quickest exit: 前 = front, 中 = middle, 後 = rear (寄り = "end of").
export function carPos(g: string): string {
  const m: Record<string, string> = { 前: 'front', 中: 'middle', 中央: 'middle', 後: 'rear', 後ろ: 'rear', 前寄り: 'front end', 後寄り: 'rear end', 中央寄り: 'middle' };
  const k = g.trim();
  return m[k] ? `${m[k]} of the train` : k;
}

const JP = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const JP_RUN = /[\u3005-\u3007\u3040-\u30ff\u3400-\u9fff\uff10-\uff5a（）・ー\-]*[\u3005\u3040-\u30ff\u3400-\u9fff][\u3005-\u3007\u3040-\u30ff\u3400-\u9fff（）・ー\-]*/g;

/**
 * NAVITIME on RapidAPI only returns Japanese names. Replace Japanese runs in the
 * route with English (via `translate`), keeping every StationRef.ja as the
 * original so the app can still show the Japanese on signs. Names that can't be
 * translated stay in Japanese rather than being guessed.
 */
export async function englishNames(options: JourneyOption[], translate: (names: string[]) => Promise<Record<string, string>>, cache: Map<string, string>): Promise<JourneyOption[]> {
  const found = new Set<string>();
  const walk = (v: unknown, key?: string, fn?: (s: string) => string): unknown => {
    if (typeof v === 'string') {
      if (key === 'ja' || key === 'sourceNote' || !JP.test(v)) return v;
      const norm = v.normalize('NFKC');
      if (!fn) {
        for (const m of norm.match(JP_RUN) ?? []) found.add(m);
        return v;
      }
      return fn(norm);
    }
    if (Array.isArray(v)) return v.map((x) => walk(x, key, fn));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k, fn)]));
    return v;
  };
  walk(options);
  // Whole "JR山手線"-style names read better than piecewise runs, so also send names that start with Latin letters.
  for (const o of options) for (const l of o.lines ?? []) if (JP.test(l.name)) found.add(l.name.normalize('NFKC'));
  const missing = [...found].filter((n) => !cache.has(n));
  if (missing.length) {
    try {
      const got = await translate(missing.slice(0, 120));
      for (const [ja, en] of Object.entries(got)) if (en && !JP.test(en)) cache.set(ja, en);
      if (cache.size > 5000) cache.clear();
    } catch {
      /* keep Japanese if translation fails */
    }
  }
  // Longest names first, so "JR山手線" wins over its "山手線" piece.
  const keys = [...found].filter((k) => cache.has(k)).sort((a, b) => b.length - a.length);
  const tr = (s: string) => {
    for (const k of keys) if (s.includes(k)) s = s.split(k).join(cache.get(k)!);
    return s;
  };
  return walk(options, undefined, tr) as JourneyOption[];
}

const TRAIN_TYPES = /train|subway|shinkansen|superexpress|rapid|express|local|monorail|tram/;

export function parseNavitime(items: Item[], fromName: string, toName: string): JourneyOption[] {
  return items.slice(0, 5).map((it, idx) => {
    const secs = it.sections ?? [];
    const steps: JourneyStep[] = [];
    const lines: LineRef[] = [];
    let n = 0;
    const id = () => `n${idx}-${n++}`;
    let rideCount = 0;
    let walkM = 0;

    for (let i = 0; i < secs.length; i++) {
      const s = secs[i];
      if (s.type !== 'move') continue;
      const prev = secs[i - 1] as Pt | undefined;
      const next = secs[i + 1] as Pt | undefined;
      const st = (p: Pt | undefined, which: 'departure' | 'arrival'): StationRef | undefined =>
        p?.name ? { en: p.name, ja: p.name, code: code(p.numbering, which), coord: p.coord ? { lat: p.coord.lat, lng: p.coord.lon } : undefined } : undefined;

      if (s.move === 'walk') {
        walkM += s.distance ?? 0;
        const isLast = i === secs.length - 2;
        steps.push({
          id: id(),
          kind: 'walk',
          title: isLast ? `Walk to ${toName}` : next?.name ? `Walk to ${next.name}` : 'Walk',
          detail: `About ${s.time ?? '?'} min (${s.distance ?? '?'} m).${prev?.gateway ? ` Leave via ${prev.gateway}.` : ''}`,
          durationMin: s.time,
          distanceM: s.distance,
          exit: prev?.gateway ? V(prev.gateway) : undefined,
          coord: next?.coord ? { lat: next.coord.lat, lng: next.coord.lon } : undefined,
        });
        continue;
      }

      const isTrain = TRAIN_TYPES.test(s.move ?? '') || TRAIN_TYPES.test(s.transport?.type ?? '');
      const line: LineRef = { name: s.line_name ?? s.transport?.name ?? 'Line', color: s.transport?.color ?? '#555555', operator: s.transport?.company?.name };
      lines.push(line);
      const link = s.transport?.links?.[0];
      const dir = link?.destination?.name || dirWord(link?.direction);
      const board = st(prev, 'departure');
      const alight = st(next, 'arrival');

      if (rideCount > 0) {
        steps.push({ id: id(), kind: 'transfer', title: `Transfer at ${prev?.name ?? 'this station'}`, detail: `Change to the ${line.name}.`, station: board, line });
      } else if (isTrain && board) {
        steps.push({ id: id(), kind: 'enter_station', title: `Enter ${board.en}`, detail: 'Tap your IC card (Suica/PASMO/ICOCA) at the gate, or buy a ticket.', station: board, icCard: { value: null, verified: false, note: 'IC cards work on almost all city lines; Shinkansen/limited express need a separate ticket.' } });
      }
      rideCount++;
      steps.push({
        id: id(),
        kind: isTrain ? 'board' : 'bus',
        title: `Board the ${line.name}${dir ? ` heading towards ${dir}` : ''}`,
        detail: `${s.transport?.name && s.transport.name !== line.name ? `${s.transport.name}. ` : ''}${s.transport?.getoff ? `Best car for exiting: ${carPos(s.transport.getoff)}.` : ''}`.trim() || 'Check the destination shown on the train.',
        station: board,
        line,
        platform: V(prev?.start_platform, 'Not provided — check departure boards'),
        direction: V(dir),
        trainType: V(s.transport?.name),
        departTime: V(hhmm(s.from_time)),
      });
      steps.push({
        id: id(),
        kind: 'ride',
        title: `Ride to ${next?.name ?? 'your stop'}`,
        detail: `${s.time ?? '?'} min${s.stop_count ? `, ${s.stop_count} stops` : ''}. Watch the screen above the doors.`,
        line,
        toStation: alight,
        arriveTime: V(hhmm(s.to_time)),
        stops: V(s.stop_count),
        platform: V(next?.goal_platform),
        durationMin: s.time,
      });
    }
    steps.push({ id: id(), kind: 'arrive', title: `Arrive at ${toName}`, detail: 'You have arrived.' });

    const sm = it.summary?.move ?? {};
    const fare = sm.fare?.unit_48 ?? sm.fare?.unit_0; // unit_0 = ordinary ticket fare; unit_48 is treated as the IC-card fare when present (confirm against your NAVITIME contract docs)
    return {
      id: `navitime-${idx}`,
      label: lines.length ? lines.map((l) => l.name).join(' → ') : 'Walking route',
      summary: `${sm.transit_count ?? 0} transfer(s) · departs ${hhmm(sm.from_time) ?? '—'} · arrives ${hhmm(sm.to_time) ?? '—'}`,
      provenance: 'live',
      sourceNote: `Live timetable route from NAVITIME, searched ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Tokyo' })} JST. Delays and platform changes are possible — watch station boards.`,
      mode: 'transit',
      durationMin: V(sm.time),
      fareJpy: V(fare),
      walkM: V(sm.walk_distance ?? walkM),
      transfers: V(sm.transit_count),
      luggageScore: Math.max(1, 5 - (sm.transit_count ?? 0) - (walkM > 800 ? 1 : 0)),
      stepFree: { value: null, verified: false, note: 'Accessibility not provided by this search.' },
      tags: [],
      steps,
      lines,
      from: { name: fromName },
      to: { name: toName },
      fetchedAt: new Date().toISOString(),
    } satisfies JourneyOption;
  });
}

export async function navitimeTransit(o: {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  fromName: string;
  toName: string;
  order?: string;
  rapidApiKey?: string;
  baseUrl?: string;
}): Promise<JourneyOption[]> {
  const params = new URLSearchParams({
    start: `${o.from.lat},${o.from.lng}`,
    goal: `${o.to.lat},${o.to.lng}`,
    start_time: nowJst(),
    limit: '5',
    datum: 'wgs84',
    coord_unit: 'degree',
    order: ['time_optimized', 'time', 'fare', 'transit', 'walk_distance'].includes(o.order ?? '') ? o.order! : 'time_optimized',
  });
  let url: string;
  const headers: Record<string, string> = {};
  if (o.baseUrl) {
    params.set('lang', 'en');
    url = `${o.baseUrl.replace(/\/$/, '')}/route_transit?${params}`;
  } else {
    url = `https://navitime-route-totalnavi.p.rapidapi.com/route_transit?${params}`;
    headers['X-RapidAPI-Key'] = o.rapidApiKey!;
    headers['X-RapidAPI-Host'] = 'navitime-route-totalnavi.p.rapidapi.com';
  }
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`NAVITIME ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { items?: Item[] };
  return parseNavitime(j.items ?? [], o.fromName, o.toName);
}
