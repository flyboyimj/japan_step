import { describe, expect, it, vi } from 'vitest';
import { parseMapsLink, haversineM } from '../src/lib/geo';
import { searchGazetteer, nearestStation } from '../src/data/stations';
import { findScenario, rankOptions, DEMO_TRIPS } from '../src/data/journeys';
import { estimateTaxi, planJourney, resolveDestination } from '../src/lib/routing';
import { offlineTranslate } from '../src/data/phrases';
import { orderGeographically } from '../src/pages/Trip';
import { parseNavitime } from '../server/navitime';

// No backend in unit tests: every /api call fails → offline/reference behaviour.
vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));

describe('Google Maps link parsing', () => {
  it('reads @lat,lng links', () => {
    const r = parseMapsLink('https://www.google.com/maps/place/Tokyo+Tower/@35.6585805,139.7454329,17z');
    expect(r?.coord?.lat).toBeCloseTo(35.6586, 3);
    expect(r?.query).toBe('Tokyo Tower');
  });
  it('reads ?q= links', () => {
    expect(parseMapsLink('https://maps.google.com/?q=35.1,135.2')?.coord).toEqual({ lat: 35.1, lng: 135.2 });
    expect(parseMapsLink('https://www.google.com/maps/search/?api=1&query=Kinkakuji')?.query).toBe('Kinkakuji');
  });
  it('flags short links it cannot expand offline', () => {
    expect(parseMapsLink('https://maps.app.goo.gl/abc123')?.shortLink).toBe(true);
  });
  it('ignores non-map text', () => {
    expect(parseMapsLink('Shibuya')).toBeNull();
  });
});

describe('offline gazetteer', () => {
  it('finds stations by English, Japanese and alias', () => {
    expect(searchGazetteer('shibuya')[0]).toMatchObject({ kind: 'station' });
    expect(searchGazetteer('渋谷').length).toBeGreaterThan(0);
    expect(searchGazetteer('Ota City')[0]).toMatchObject({ kind: 'station', station: { code: 'KK17' } });
  });
  it('nearest station', () => {
    expect(nearestStation({ lat: 35.6905, lng: 139.7003 }).en).toBe('Shinjuku');
  });
});

describe('reference journeys (test scenarios)', () => {
  it.each(DEMO_TRIPS.map((t) => [t.label, t.from, t.to]))('%s has step-by-step options', (_l, from, to) => {
    const opts = findScenario(from, to)!;
    expect(opts.length).toBeGreaterThan(0);
    for (const o of opts) {
      expect(o.provenance).toBe('reference'); // never presented as live
      expect(o.steps.length).toBeGreaterThan(2);
      expect(o.steps.at(-1)!.kind).toBe('arrive');
      // platforms are never claimed as verified in reference data
      for (const s of o.steps) if (s.platform) expect(s.platform.verified).toBe(false);
    }
  });
  it('preference ranking works', () => {
    const opts = findScenario('Haneda Airport Terminal 3', 'Shibuya')!;
    expect(rankOptions(opts, 'cheapest')[0].id).toBe('hnd-sby-kk-jy');
    expect(rankOptions(opts, 'luggage')[0].id).toBe('hnd-sby-bus');
  });
});

describe('planning offline', () => {
  it('adds taxi/walk estimates and reference routes, with a notice', async () => {
    const shinjuku = { name: 'Shinjuku', coord: { lat: 35.6896, lng: 139.7006 }, station: nearestStation({ lat: 35.6896, lng: 139.7006 }), source: 'gazetteer' as const };
    const akb = (await resolveDestination('Akihabara')).results[0];
    const r = await planJourney(shinjuku, akb);
    expect(r.options.some((o) => o.provenance === 'reference')).toBe(true);
    expect(r.options.some((o) => o.mode === 'taxi')).toBe(true);
    expect(r.notices.length).toBeGreaterThan(0);
  });
  it('does not invent trains for unknown routes — offers hand-off instead', async () => {
    const from = { name: 'A', coord: { lat: 35.6896, lng: 139.7006 }, source: 'coords' as const };
    const to = { name: 'Tokyo Tower', coord: { lat: 35.6586, lng: 139.7454 }, source: 'coords' as const };
    const r = await planJourney(from, to);
    expect(r.options.find((o) => o.mode === 'transit')?.id).toBe('handoff');
  });
  it('rejects empty input politely', async () => {
    expect((await resolveDestination('  ')).message).toBeTruthy();
  });
});

describe('helpers', () => {
  it('taxi estimate is plausible for ~5 km in Tokyo', () => {
    const t = estimateTaxi(5000);
    expect(t.fare).toBeGreaterThan(2000);
    expect(t.fare).toBeLessThan(4000);
  });
  it('offline phrasebook translation both ways', () => {
    expect(offlineTranslate('Where is the station?', 'ja')?.ja).toBe('駅はどこですか？');
    expect(offlineTranslate('ありがとうございます', 'en')?.en).toMatch(/Thank you/);
  });
  it('orders stops geographically', () => {
    const pts = [{ n: 'far', coord: { lat: 35.0, lng: 135.7 } }, { n: 'a', coord: { lat: 35.68, lng: 139.7 } }, { n: 'b', coord: { lat: 35.69, lng: 139.71 } }];
    expect(orderGeographically(pts, { lat: 35.68, lng: 139.7 }).map((p) => p.n)).toEqual(['a', 'b', 'far']);
    expect(haversineM({ lat: 35, lng: 139 }, { lat: 35, lng: 139 })).toBe(0);
  });
});

describe('NAVITIME parser', () => {
  it('maps sections to steps with verified fields', () => {
    const opts = parseNavitime(
      [
        {
          summary: { move: { time: 20, transit_count: 0, walk_distance: 300, fare: { unit_0: 210 }, from_time: '2026-12-13T10:00:00+09:00', to_time: '2026-12-13T10:20:00+09:00' } },
          sections: [
            { type: 'point', name: 'start' },
            { type: 'move', move: 'walk', time: 3, distance: 200 },
            { type: 'point', name: '新宿', numbering: { departure: [{ symbol: 'JB', number: '10' }] }, start_platform: '13' },
            { type: 'move', move: 'local_train', line_name: 'JR中央・総武線各駅停車', time: 17, from_time: '2026-12-13T10:03:00+09:00', to_time: '2026-12-13T10:20:00+09:00', transport: { color: '#FFD400', links: [{ direction: '千葉方面' }] } },
            { type: 'point', name: '秋葉原', numbering: { arrival: [{ symbol: 'JB', number: '19' }] }, gateway: '電気街口' },
            { type: 'move', move: 'walk', time: 2, distance: 100 },
            { type: 'point', name: 'goal' },
          ],
        },
      ],
      'Start',
      'Akihabara',
    );
    const o = opts[0];
    expect(o.provenance).toBe('live');
    expect(o.fareJpy).toEqual({ value: 210, verified: true });
    const board = o.steps.find((s) => s.kind === 'board')!;
    expect(board.platform).toEqual({ value: '13', verified: true });
    expect(board.station?.code).toBe('JB10');
    expect(board.departTime?.value).toBe('10:03');
    expect(o.steps.find((s) => s.kind === 'ride')!.toStation?.code).toBe('JB19');
    expect(o.steps.at(-1)!.kind).toBe('arrive');
  });
});

describe('loose offline search', () => {
  it.each([['Anamori inari', 'Anamori-inari'], ['anamoriinari station', 'Anamori-inari'], ['Akihabra', 'Akihabara'], ['shinjiku', 'Shinjuku'], ['Ryōgoku', 'Ryogoku'], ['穴守稲荷', 'Anamori-inari']])('%s → %s', (q, en) => {
    const hits = searchGazetteer(q);
    const names = hits.map((h) => (h.kind === 'station' ? h.station.en : h.landmark.nearestStation));
    expect(names.slice(0, 2)).toContain(en);
  });
  it('finds Anamori Inari Shrine as a landmark', () => {
    expect(searchGazetteer('Anamori Inari shrine')[0]).toMatchObject({ kind: 'landmark' });
  });
  it('does not match garbage', () => {
    expect(searchGazetteer('xqzv')).toEqual([]);
  });
});

describe('NAVITIME English names', () => {
  it('replaces Japanese names but keeps station ja, and longest names win', async () => {
    const { englishNames, carPos } = await import('../server/navitime');
    const opt: any = {
      label: 'ＪＲ山手線 → 京急本線',
      lines: [{ name: 'ＪＲ山手線', color: '#80C241' }, { name: '京急本線', color: '#f00' }],
      steps: [{ title: 'Enter 渋谷', station: { en: '渋谷', ja: '渋谷' } }],
      sourceNote: 'NAVITIME',
    };
    const dict: Record<string, string> = { 'JR山手線': 'JR Yamanote Line', 山手線: 'Yamanote Line', 京急本線: 'Keikyu Main Line', 渋谷: 'Shibuya' };
    const calls: string[][] = [];
    const [o] = (await englishNames([opt], async (n) => { calls.push(n); return Object.fromEntries(n.filter((x) => dict[x]).map((x) => [x, dict[x]])); }, new Map())) as any[];
    expect(o.label).toBe('JR Yamanote Line → Keikyu Main Line');
    expect(o.lines[0].name).toBe('JR Yamanote Line');
    expect(o.steps[0].title).toBe('Enter Shibuya');
    expect(o.steps[0].station).toEqual({ en: 'Shibuya', ja: '渋谷' });
    expect(calls.length).toBe(1);
    expect(carPos('前')).toBe('front of the train');
  });
  it('keeps Japanese when translation fails', async () => {
    const { englishNames } = await import('../server/navitime');
    const [o] = (await englishNames([{ label: '渋谷', lines: [], steps: [] } as any], async () => { throw new Error('x'); }, new Map())) as any[];
    expect(o.label).toBe('渋谷');
  });
});

describe('toEnglish for places and walking steps', () => {
  it('translates names and street names, keeps nameJa/addressJa', async () => {
    const { toEnglish } = await import('../server/english');
    const dict: Record<string, string> = { '札幌ラーメン': 'Sapporo Ramen', 'マルロク': 'Maruroku', '玉川通り/国道246号': 'Tamagawa-dori Ave/Route 246' };
    const tr = async (n: string[]) => Object.fromEntries(n.filter((x) => dict[x]).map((x) => [x, dict[x]]));
    const [p] = await toEnglish([{ name: '札幌ラーメン マルロク', nameJa: '札幌ラーメン マルロク' }], tr, new Map());
    expect(p).toEqual({ name: 'Sapporo Ramen Maruroku', nameJa: '札幌ラーメン マルロク' });
    const [s] = await toEnglish([{ text: 'Head west on 玉川通り/国道246号', distanceM: 88 }], tr, new Map());
    expect(s.text).toBe('Head west on Tamagawa-dori Ave/Route 246');
  });
});

describe('NAVITIME wording', () => {
  it('names exits and cars in English', async () => {
    const { exitName, carPos } = await import('../server/navitime');
    expect(exitName('7番出口')).toBe('Exit 7');
    expect(exitName('Ａ３出口')).toBe('Exit A3');
    expect(exitName('東口')).toBe('East Exit');
    expect(exitName('豊洲駅7番出口')).toBe('豊洲駅 Exit 7');
    expect(exitName('1A出口')).toBe('Exit 1A');
    expect(exitName('A出口')).toBe('Exit A');
    expect(exitName('7番口')).toBe('Exit 7');
    expect(exitName('1A口')).toBe('Exit 1A');
    expect(carPos('6')).toBe('car 6');
  });
});

describe('rankPlaces', () => {
  it('weights rating by review count, and sorts by distance or popularity', async () => {
    const { rankPlaces } = await import('../src/lib/rank');
    const mk = (id: string, rating: number, ratingCount: number, distanceM: number) => ({ id, name: id, category: 'x', coord: { lat: 0, lng: 0 }, rating, ratingCount, distanceM, provenance: 'live' as const });
    const list = [mk('tiny5', 5, 3, 100), mk('big46', 4.6, 20000, 900), mk('mid4', 4.0, 500, 50)];
    expect(rankPlaces(list, 'top').map((p) => p.id)).toEqual(['big46', 'tiny5', 'mid4']);
    expect(rankPlaces(list, 'near')[0].id).toBe('mid4');
    expect(rankPlaces(list, 'popular')[0].id).toBe('big46');
  });
});

describe('buildLegs', () => {
  it('turns NAVITIME steps into walk → ride → ride → walk legs', async () => {
    const { buildLegs } = await import('../src/components/RouteTimeline');
    const V = (value: any) => ({ value, verified: true });
    const line = (name: string) => ({ name, color: '#f00' });
    const o: any = {
      from: { name: 'A', coord: { lat: 1, lng: 1 } }, to: { name: 'B', coord: { lat: 2, lng: 2 } },
      steps: [
        { id: '1', kind: 'walk', title: 'Walk to Shibuya', detail: '', durationMin: 2, distanceM: 130, coord: { lat: 1.1, lng: 1.1 } },
        { id: '2', kind: 'enter_station', title: '', detail: '' },
        { id: '3', kind: 'board', title: '', detail: 'Best car for exiting: car 6.', line: line('Ginza'), station: { en: 'Shibuya', ja: '渋谷' }, departTime: V('10:00'), platform: V('2'), direction: V('Asakusa') },
        { id: '4', kind: 'ride', title: '', detail: '', toStation: { en: 'Ginza', ja: '銀座', coord: { lat: 1.5, lng: 1.5 } }, arriveTime: V('10:16'), durationMin: 16, stops: V(8) },
        { id: '5', kind: 'transfer', title: '', detail: '' },
        { id: '6', kind: 'board', title: '', detail: '', line: line('Hibiya'), station: { en: 'Ginza', ja: '銀座' }, departTime: V('10:20') },
        { id: '7', kind: 'ride', title: '', detail: '', toStation: { en: 'Tsukiji', ja: '築地' }, arriveTime: V('10:24'), durationMin: 4 },
        { id: '8', kind: 'walk', title: 'Walk to B', detail: '', durationMin: 5, distanceM: 300, exit: V('Exit 1') },
        { id: '9', kind: 'arrive', title: '', detail: '' },
      ],
    };
    const legs = buildLegs(o) as any[];
    expect(legs.map((l) => l.kind)).toEqual(['walk', 'ride', 'ride', 'walk']);
    expect(legs[1]).toMatchObject({ depart: '10:00', arrive: '10:16', platform: '2', car: 'car 6', minutes: 16, stops: 8, transfer: false });
    expect(legs[1].alight.en).toBe('Ginza');
    expect(legs[2].transfer).toBe(true);
    expect(legs[3]).toMatchObject({ exit: 'Exit 1', from: { lat: 1.5, lng: 1.5 }, toCoord: { lat: 2, lng: 2 } });
  });
});

describe('popular stations', () => {
  it('every curated stop is a known station with coordinates', async () => {
    const { POPULAR_STOPS } = await import('../src/data/popular');
    const { stationByName } = await import('../src/data/stations');
    const missing = POPULAR_STOPS.flatMap((g) => g.stops).filter((p) => !stationByName(p.station)?.coord).map((p) => p.station);
    expect(missing).toEqual([]);
  });
});
