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
  source: 'gazetteer' | 'geocode' | 'link' | 'coords' | 'saved' | 'location';
}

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
  if (status.geocode) {
    try {
      const g = await api.geocode(q, near);
      for (const r of g.results) results.push({ name: r.name || r.address, coord: r.coord, station: nearestStation(r.coord), source: 'geocode' });
    } catch {
      /* fall through to offline results */
    }
  }
  if (!results.length)
    return {
      results: [],
      message: status.geocode
        ? 'No matching place found. Try a station name, landmark or full address.'
        : 'Address search needs the Google Geocoding key (see README). Offline you can search major stations and landmarks — e.g. "Shibuya", "Senso-ji", "Kyoto".',
    };
  return { results };
}

/** Tokyo-style taxi meter estimate (23 wards): ¥500 first 1.096 km, then ¥100 / 255 m. */
export function estimateTaxi(straightM: number) {
  const roadM = straightM * 1.35;
  const fare = roadM <= 1096 ? 500 : 500 + Math.ceil((roadM - 1096) / 255) * 100;
  const min = Math.round(roadM / 1000 / 22 * 60) + 3;
  return { fare: Math.round(fare / 10) * 10, min, roadM };
}

function taxiOption(from: Place0, to: Place0, straightM: number): JourneyOption {
  const t = estimateTaxi(straightM);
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
    sourceNote: 'Fare and time are app estimates (Tokyo meter rates, straight-line × 1.35). Tolls, night surcharge (22:00–05:00, +20%) and traffic are not included.',
    mode: 'taxi',
    durationMin: { value: t.min, verified: false },
    fareJpy: { value: t.fare, verified: false, note: 'Estimate' },
    walkM: { value: 0, verified: false },
    transfers: { value: 0, verified: true },
    luggageScore: 5,
    stepFree: { value: null, verified: false, note: 'Universal-design (JPN Taxi) cars fit folding wheelchairs; ask for one.' },
    tags: ['taxi', 'luggage', 'least_walking', 'easiest'],
    steps,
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
    tags: ['walking', 'cheapest'],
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
  if (straight != null) {
    if (straight < 3000) options.push(walkOption(from, to, straight));
    if (straight < 80000) options.push(taxiOption(from, to, straight));
    if (!options.some((o) => o.mode === 'transit' || o.mode === 'bus') && straight > 600) options.unshift(handoffOption(from, to));
  }
  if (opts.luggage) options.sort((a, b) => b.luggageScore - a.luggageScore);
  return { options, notices };
}

export { stationByName, nearestStation };
