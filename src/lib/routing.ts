// Journey planning: resolves a destination, then assembles route options
// from (1) live providers when configured, (2) curated reference routes for
// known test journeys, (3) app-computed taxi/walk estimates. Nothing here
// fabricates train data for unknown routes — if no live provider is set up,
// the user is offered Google Maps / NAVITIME hand-off instead.
import type { JourneyOption, JourneyStep, LatLng } from './types';
import { api, getStatus } from './api';
import { haversineM, googleMapsDirectionsUrl, parseMapsLink, walkMinutes } from './geo';
import { nearestStation, searchGazetteer, stationByName, type StationInfo } from '../data/stations';
import { findScenario } from '../data/journeys';

export interface Place0 {
  name: string;
  nameJa?: string;
  coord?: LatLng;
  station?: StationInfo; // nearest/matching known station
  source: 'gazetteer' | 'geocode' | 'place' | 'link' | 'coords' | 'saved' | 'location';
  address?: string;
}

const TOKYO: LatLng = { lat: 35.681, lng: 139.767 };

export async function resolveDestination(input: string, near?: LatLng): Promise<{ results: Place0[]; message?: string }> {
  const q = input.trim();
  if (!q) return { results: [], message: 'Type, speak or paste where you want to go.' };

  const coordMatch = q.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{2,3}\.\d+)$/);
  if (coordMatch) {
    const coord = { lat: +coordMatch[1], lng: +coordMatch[2] };
    return { results: [{ name: `${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)}`, coord, station: nearestStation(coord), source: 'coords' }] };
  }

  const link = parseMapsLink(q);
  if (link) {
    if (link.shortLink)
      return {
        results: [],
        message: 'Short Google Maps links (maps.app.goo.gl) can\'t be read directly. In Google Maps tap Share → Copy link on a desktop, or type the place name instead.',
      };
    if (link.coord) return { results: [{ name: link.query ?? 'Pinned location', coord: link.coord, station: nearestStation(link.coord), source: 'link' }] };
    if (link.query) return resolveDestination(link.query, near);
  }

  const results: Place0[] = searchGazetteer(q).map((h) =>
    h.kind === 'station'
      ? { name: `${h.station.en} Station`, nameJa: `${h.station.ja}駅`, coord: h.station.coord, station: h.station, source: 'gazetteer' as const }
      : { name: h.landmark.name, nameJa: h.landmark.ja, coord: h.landmark.coord, station: stationByName(h.landmark.nearestStation), source: 'gazetteer' as const },
  );

  const status = await getStatus();
  const live: Place0[] = [];
  const near1 = (c: LatLng) => results.some((r) => r.coord && haversineM(r.coord, c) < 150) || live.some((r) => r.coord && haversineM(r.coord, c) < 150);
  // Named places (shops, restaurants, hotels, sights) anywhere in Japan, via Google Places text search.
  if (status.places) {
    try {
      const p = await api.places('search', near ?? TOKYO, q);
      for (const r of p.places.slice(0, 6)) if (!near1(r.coord)) live.push({ name: r.name, nameJa: r.nameJa, coord: r.coord, address: r.address, station: nearestStation(r.coord), source: 'place' });
    } catch {
      /* fall through */
    }
  }
  // Addresses (and anything Places missed) via geocoding.
  if (status.geocode && (live.length === 0 || /\d/.test(q))) {
    try {
      const g = await api.geocode(q, near);
      for (const r of g.results) if (!near1(r.coord)) live.push({ name: r.name || r.address, coord: r.coord, address: r.address, station: nearestStation(r.coord), source: 'geocode' });
    } catch {
      /* fall through to offline results */
    }
  }
  // Exact offline matches (stations, landmarks) first, then live results.
  const simple = (s: string) => s.toLowerCase().replace(/ station$/, '').replace(/[^a-z0-9]/g, '');
  const exact = results.some((r) => simple(r.name) === simple(q));
  const all = exact || !live.length ? [...results, ...live] : [...live, ...results];
  if (!all.length)
    return {
      results: [],
      message: status.places || status.geocode
        ? `Couldn't find "${q}". Try adding the area (e.g. "${q} Shinjuku"), a station name, or the full address.`
        : `"${q}" isn't in JapanStep's offline list, and live search needs a connection. Try a nearby station name.`,
    };
  return { results: all.slice(0, 8) };
}

/** Tokyo-style taxi meter estimate (23 wards): ¥500 first 1.096 km, then ¥100 / 255 m. */
export function estimateTaxi(straightM: number) {
  const roadM = straightM * 1.35;
  const fare = roadM <= 1096 ? 500 : 500 + Math.ceil((roadM - 1096) / 255) * 100;
  const min = Math.round(roadM / 1000 / 22 * 60) + 3;
  return { fare: Math.round(fare / 10) * 10, min, roadM };
}

function taxiOption(from: Place0, to: Place0, straightM: number, drive?: LiveRoute | null): JourneyOption {
  const t = estimateTaxi(straightM);
  if (drive) {
    const roadM = drive.distanceM;
    t.fare = Math.round((roadM <= 1096 ? 500 : 500 + Math.ceil((roadM - 1096) / 255) * 100) / 10) * 10;
    t.min = drive.durationMin + 2;
  }
  const steps: JourneyStep[] = [
    { id: 't1', kind: 'taxi', title: 'Find a taxi stand or hail a taxi', detail: 'A red light/sign "空車" in the windscreen means the taxi is free. At stations, use the taxi rank (タクシー乗り場). The rear left door opens automatically — don\'t touch it.', signs: [{ en: 'Taxi stand', ja: 'タクシー乗り場' }, { en: 'Vacant', ja: '空車' }] },
    { id: 't2', kind: 'taxi', title: 'Show the driver your destination in Japanese', detail: `Tap "Show driver" to display the address full-screen. Destination: ${to.name}${to.nameJa ? ` (${to.nameJa})` : ''}.`, phrase: { en: `Please take me to ${to.name}.`, ja: `${to.nameJa ?? to.name}までお願いします。`, romaji: `${to.nameJa ? '' : to.name + ' '}made onegai shimasu.` } },
    { id: 't3', kind: 'taxi', title: 'Pay at the end', detail: 'Most taxis accept credit cards and IC cards; some only take cash. No tip.' },
    { id: 't4', kind: 'arrive', title: 'You have arrived', detail: 'Check you have all your bags before the door closes.' },
  ];
  return {
    id: 'taxi',
    label: 'Taxi',
    summary: 'Door to door. Show the driver the Japanese address.',
    provenance: 'estimate',
    sourceNote: drive
      ? 'Time is the live driving time from Google; fare is estimated from that road distance at Tokyo meter rates. Tolls and the night surcharge (22:00–05:00, +20%) are not included.'
      : 'Fare and time are app estimates (Tokyo meter rates, straight-line × 1.35). Tolls, night surcharge (22:00–05:00, +20%) and traffic are not included.',
    mode: 'taxi',
    durationMin: { value: t.min, verified: !!drive },
    fareJpy: { value: t.fare, verified: false, note: 'Estimate' },
    path: drive?.path,
    walkM: { value: 0, verified: false },
    transfers: { value: 0, verified: true },
    luggageScore: 5,
    stepFree: { value: null, verified: false, note: 'Universal-design (JPN Taxi) cars fit folding wheelchairs; ask for one.' },
    tags: ['taxi', 'luggage', 'least_walking', ...(straightM > 1500 ? ['easiest' as const] : [])],
    steps,
    from: { name: from.name, coord: from.coord },
    to: { name: to.name, coord: to.coord },
    fetchedAt: new Date().toISOString(),
  };
}

type LiveRoute = { durationMin: number; distanceM: number; steps: { text: string; distanceM: number }[]; path?: LatLng[] };

function liveWalkOption(from: Place0, to: Place0, r: LiveRoute): JourneyOption {
  return {
    id: 'walk',
    label: 'Walk',
    summary: `${r.durationMin} min on foot, ${r.distanceM >= 1000 ? `${(r.distanceM / 1000).toFixed(1)} km` : `${r.distanceM} m`}.`,
    provenance: 'live',
    sourceNote: 'Walking route from Google Maps data, shown in JapanStep.',
    mode: 'walk',
    durationMin: { value: r.durationMin, verified: true },
    fareJpy: { value: 0, verified: true },
    walkM: { value: r.distanceM, verified: true },
    transfers: { value: 0, verified: true },
    luggageScore: r.distanceM < 800 ? 3 : 1,
    stepFree: { value: null, verified: false },
    tags: ['walking', 'cheapest', ...(r.distanceM < 700 ? ['easiest' as const] : [])],
    steps: [
      ...r.steps.map((s, i) => ({ id: `w${i}`, kind: 'walk' as const, title: s.text.split('\n')[0], detail: [s.text.split('\n').slice(1).join(' '), s.distanceM ? `${s.distanceM} m` : ''].filter(Boolean).join(' · ') || 'Continue.', distanceM: s.distanceM, coord: r.path?.[Math.min(r.path.length - 1, Math.round(((i + 1) / r.steps.length) * (r.path.length - 1)))] })),
      { id: 'wa', kind: 'arrive' as const, title: `Arrive at ${to.name}`, detail: to.nameJa ? `Look for signs saying ${to.nameJa}.` : 'Check the building name matches your destination.' },
    ],
    path: r.path,
    from: { name: from.name, coord: from.coord },
    to: { name: to.name, coord: to.coord },
    fetchedAt: new Date().toISOString(),
  };
}

function walkOption(from: Place0, to: Place0, straightM: number): JourneyOption {
  const m = straightM * 1.25;
  return {
    id: 'walk',
    label: 'Walk',
    summary: `About ${walkMinutes(m)} minutes on foot.`,
    provenance: 'estimate',
    sourceNote: 'Walking time is an app estimate (straight-line × 1.25 at 4.5 km/h). Use "Show me on the map" for the street route.',
    mode: 'walk',
    durationMin: { value: walkMinutes(m), verified: false },
    fareJpy: { value: 0, verified: true },
    walkM: { value: Math.round(m), verified: false },
    transfers: { value: 0, verified: true },
    luggageScore: m < 800 ? 3 : 1,
    stepFree: { value: null, verified: false },
    tags: ['walking', 'cheapest', ...(m < 700 ? ['easiest' as const] : [])],
    steps: [
      { id: 'w1', kind: 'walk', title: `Walk to ${to.name}`, detail: `It is about ${Math.round(m / 10) * 10} m. Open the map to follow the street route; keep left on busy pavements and cross only at crossings.`, coord: to.coord, distanceM: Math.round(m) },
      { id: 'w2', kind: 'arrive', title: 'You have arrived', detail: to.nameJa ? `Look for signs saying ${to.nameJa}.` : 'Check the building name matches your destination.' },
    ],
    from: { name: from.name, coord: from.coord },
    to: { name: to.name, coord: to.coord },
    fetchedAt: new Date().toISOString(),
  };
}

function handoffOption(from: Place0, to: Place0): JourneyOption {
  const url = googleMapsDirectionsUrl({ name: to.name, coord: to.coord }, 'transit', from.coord);
  return {
    id: 'handoff',
    label: 'Live train times (opens Google Maps)',
    summary: 'Live train/subway routing is not connected in this app yet. Open the route in Google Maps for live times, then use JapanStep for translation and help.',
    provenance: 'estimate',
    sourceNote: 'JapanStep does not invent train routes. Configure NAVITIME (see README) for in-app live transit.',
    mode: 'transit',
    durationMin: { value: null, verified: false },
    fareJpy: { value: null, verified: false },
    walkM: { value: null, verified: false },
    transfers: { value: null, verified: false },
    luggageScore: 3,
    stepFree: { value: null, verified: false },
    tags: [],
    steps: [
      { id: 'h1', kind: 'info', title: 'Open live directions', detail: 'Tap "Open in Google Maps" below to see live trains, platforms and times.' },
    ],
    externalLinks: [
      { label: 'Open in Google Maps (transit)', url },
      { label: 'Open NAVITIME Japan Transit', url: 'https://japantravel.navitime.com/en/area/jp/route/' },
    ],
    from: { name: from.name, coord: from.coord },
    to: { name: to.name, coord: to.coord },
    fetchedAt: new Date().toISOString(),
  };
}

export interface PlanResult {
  options: JourneyOption[];
  notices: string[];
}

export async function planJourney(from: Place0, to: Place0, opts: { luggage?: boolean } = {}): Promise<PlanResult> {
  const notices: string[] = [];
  const options: JourneyOption[] = [];
  const status = await getStatus();

  if (from.coord && to.coord && status.transit) {
    try {
      const live = await api.transit(from.coord, to.coord, { fromName: from.name, toName: to.name });
      options.push(...live.options);
    } catch (e) {
      notices.push(`Live transit search failed (${(e as Error).message}). Showing what is available offline.`);
    }
  } else if (!status.online) {
    notices.push(navigator.onLine ? 'JapanStep server not reachable — using offline reference data.' : 'You are offline — showing saved and reference information only.');
  } else if (!status.transit) {
    notices.push('Live train routing is not configured. Showing reference routes where available.');
  }

  if (!options.length && from.station && to.station) {
    const ref = findScenario(from.station.en, to.station.en);
    if (ref) options.push(...ref);
  }

  const straight = from.coord && to.coord ? haversineM(from.coord, to.coord) : null;
  if (straight != null && from.coord && to.coord) {
    const [walk, drive] = status.routes
      ? await Promise.all([
          straight < 3000 ? api.walkDrive(from.coord, to.coord, 'WALK').catch(() => null) : Promise.resolve(null),
          straight < 80000 ? api.walkDrive(from.coord, to.coord, 'DRIVE').catch(() => null) : Promise.resolve(null),
        ])
      : [null, null];
    if (walk) {
      // NAVITIME sometimes returns a walk-only "route"; the Google street route is more useful.
      for (let k = options.length - 1; k >= 0; k--) if (options[k].provenance === 'live' && options[k].mode === 'transit' && !options[k].lines?.length) options.splice(k, 1);
      options.push(liveWalkOption(from, to, walk));
    }
    else if (straight < 3000) options.push(walkOption(from, to, straight));
    if (straight < 80000) options.push(taxiOption(from, to, straight, drive));
    const hasTransit = options.some((o) => o.mode === 'transit' || o.mode === 'bus');
    // Only hand off to another app when live train routing isn't set up at all.
    if (!hasTransit && straight > 600) {
      if (!status.transit) options.unshift(handoffOption(from, to));
      else notices.push(straight < 1500 ? 'It is close enough that walking or a taxi is quickest.' : 'No train route was found for this trip right now. Walking or a taxi is shown instead; try again in a moment.');
    }
  }
  if (opts.luggage) options.sort((a, b) => b.luggageScore - a.luggageScore);
  return { options, notices };
}

export { stationByName, nearestStation };
