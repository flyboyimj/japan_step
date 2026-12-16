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
import { toEnglish, type Translate } from './english.js';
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

// 7番出口 → Exit 7, A3出口 → Exit A3, 東口 → East Exit (others are translated later).
export function exitName(g: string): string {
  const t = g.normalize('NFKC').trim();
  const re = /([A-Za-z]?\d+[A-Za-z]?|[A-Za-z]\d*)\s*番?\s*(?:出入口|出口|口)/g;
  if (re.test(t)) return t.replace(re, ' Exit $1 ').replace(/\s+/g, ' ').trim();
  const dirs: Record<string, string> = { 東口: 'East Exit', 西口: 'West Exit', 南口: 'South Exit', 北口: 'North Exit', 中央口: 'Central Exit', 改札口: 'Ticket Gate' };
  return dirs[t] ?? t;
}

// Car position for the quickest exit: 前 = front, 中 = middle, 後 = rear (寄り = "end of").
export function carPos(g: string): string {
  const m: Record<string, string> = { 前: 'front', 中: 'middle', 中央: 'middle', 後: 'rear', 後ろ: 'rear', 前寄り: 'front end', 後寄り: 'rear end', 中央寄り: 'middle' };
  const k = g.trim();
  if (m[k]) return `${m[k]} of the train`;
  if (/^\d+$/.test(k)) return `car ${k}`;
  return k;
}

/** NAVITIME on RapidAPI only returns Japanese names: translate them, keeping each StationRef.ja. */
export async function englishNames(options: JourneyOption[], translate: Translate, cache: Map<string, string>): Promise<JourneyOption[]> {
  // Whole "JR山手線"-style line names read better than piecewise runs.
  const extra = options.flatMap((o) => (o.lines ?? []).map((l) => l.name));
  return toEnglish(options, translate, cache, extra);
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
          detail: `About ${s.time ?? '?'} min${s.distance ? ` (${s.distance} m)` : ''}.${prev?.gateway ? ` Leave via ${exitName(prev.gateway)}.` : ''}`,
          durationMin: s.time,
          distanceM: s.distance,
          exit: prev?.gateway ? V(exitName(prev.gateway)) : undefined,
          exitJa: prev?.gateway || undefined,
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

    const path = steps
      .flatMap((s) => [s.station?.coord, s.coord, s.toStation?.coord])
      .filter((c): c is { lat: number; lng: number } => !!c)
      .filter((c, k, a) => k === 0 || c.lat !== a[k - 1].lat || c.lng !== a[k - 1].lng);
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
      path: path.length > 1 ? path : undefined,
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

/**
 * NAVITIME's route search has no platform numbers. Fill the usual departure
 * platform for each boarding from a model's knowledge of the station, marked
 * unverified ("usually"); unknown ones stay "check the boards". Cached.
 */
export async function addPlatforms(
  options: JourneyOption[],
  ask: ((q: { key: string; station: string; line: string; towards: string }[]) => Promise<Record<string, string | null>>) | null,
  cache: Map<string, string | null>,
): Promise<JourneyOption[]> {
  const keyOf = (s: JourneyStep) => `${s.station?.ja ?? s.station?.en}|${s.line?.name}|${s.direction?.value ?? ''}`;
  const boards = options.flatMap((o) => o.steps).filter((s) => s.kind === 'board' && s.station && s.line && !s.platform?.value);
  const missing = [...new Map(boards.filter((s) => !cache.has(keyOf(s))).map((s) => [keyOf(s), s])).entries()].slice(0, 30);
  if (missing.length && ask) {
    try {
      const got = await ask(missing.map(([key, s], i) => ({ key: String(i), station: s.station!.ja ?? s.station!.en, line: s.line!.name, towards: s.direction?.value ?? 'unknown' })));
      missing.forEach(([key], i) => cache.set(key, got[String(i)] ?? null));
      if (cache.size > 3000) cache.clear();
    } catch {
      /* leave platforms unknown */
    }
  }
  return options.map((o) => ({
    ...o,
    steps: o.steps.map((s) => {
      if (s.kind !== 'board' || s.platform?.value) return s;
      const p = cache.get(keyOf(s));
      return p ? { ...s, platform: { value: p, verified: false, note: 'Usual platform (estimate). Confirm on the departure boards.' } } : s;
    }),
  }));
}

