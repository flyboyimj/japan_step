// Curated REFERENCE journeys for the app's test scenarios.
//
// These are researched, typical routings (lines, station names, station
// numbers, directions, exits) so the step-by-step UI can be exercised
// offline. They are NOT live data: platforms, departure times and fares are
// deliberately marked unverified, and the UI says so on every screen.
// When a live transit provider is configured (see README), live results
// replace these.
import type { JourneyOption, JourneyStep, Maybe, RoutePreference, StationRef } from '../lib/types';
import { LINES, STATIONS } from './stations';

const U = <T,>(value: T, note?: string): Maybe<NonNullable<T>> => ({ value: value as NonNullable<T> | null, verified: false, note });
/** Station ref; `code` overrides the default number with the one for the line being used (e.g. Shinjuku is JY17 on the Yamanote Line but JB10 on the Chuo-Sobu Line). */
const st = (en: string, code?: string | null): StationRef => {
  const s = STATIONS.find((x) => x.en === en);
  if (!s) throw new Error('unknown station ' + en);
  return { en: s.en, ja: s.ja, code: code === null ? undefined : code ?? s.code, coord: s.coord };
};
let n = 0;
const step = (s: Omit<JourneyStep, 'id'>): JourneyStep => ({ id: 's' + ++n, ...s });

const PLATFORM_NOTE = 'Platform not verified — follow the line colour and direction signs, or ask staff.';
const TIME_NOTE = 'Live timetable not connected — trains on this line typically run every few minutes.';

const ASK_PLATFORM = { en: 'Which platform is the train to ___?', ja: '___行きの電車は何番線ですか？', romaji: '___ yuki no densha wa nan-ban-sen desu ka?' };
const ASK_EXIT = { en: 'Where is the ___ exit?', ja: '___口はどこですか？', romaji: '___ guchi wa doko desu ka?' };
const ASK_TICKET = { en: 'I would like a ticket to ___, please.', ja: '___までの切符をください。', romaji: '___ made no kippu o kudasai.' };

const ic = (): Maybe<boolean> => ({ value: true, verified: false, note: 'Suica / PASMO / ICOCA are accepted on this line.' });

function common(o: Omit<JourneyOption, 'provenance' | 'sourceNote' | 'fetchedAt'>): JourneyOption {
  return {
    ...o,
    provenance: 'reference',
    sourceNote:
      'Reference route researched for JapanStep (not live). Lines, stations and directions are typical; platforms, times and fares are not verified — always confirm on station signs.',
    fetchedAt: '2026-12-13T00:00:00Z',
  };
}

// ---------- Shinjuku → Akihabara ----------
const shinjukuAkihabara: JourneyOption[] = [
  common({
    id: 'shj-akb-jb',
    label: 'JR Chuo-Sobu Line (yellow) — direct',
    summary: 'One yellow-line train, no transfers. Simple and cheap.',
    mode: 'transit',
    durationMin: U(17, 'Typical ride time; varies by time of day.'),
    fareJpy: U(200, 'Approximate IC fare. Check the fare chart above the ticket machines.'),
    walkM: U(450),
    transfers: { value: 0, verified: false },
    luggageScore: 4,
    stepFree: U(true, 'Both stations have elevators; finding them in Shinjuku can take time.'),
    tags: ['easiest', 'cheapest', 'fewest_transfers', 'least_walking', 'luggage', 'wheelchair'],
    lines: [LINES.JB],
    from: { name: 'Shinjuku Station', coord: st('Shinjuku', 'JB10').coord },
    to: { name: 'Akihabara Station', coord: st('Akihabara', 'JB19').coord },
    steps: [
      step({ kind: 'enter_station', title: 'Go into JR Shinjuku Station', detail: 'Enter through any JR ticket gate. Look for the green "JR" signs — not the Odakyu, Keio or Metro gates.', station: st('Shinjuku', 'JB10'), signs: [{ en: 'JR Lines', ja: 'JR線' }], phrase: ASK_PLATFORM }),
      step({ kind: 'ticket', title: 'Tap your IC card (or buy a ticket)', detail: 'Tap Suica/PASMO/ICOCA on the gate reader. Without an IC card, buy a ticket to Akihabara at a JR ticket machine (switch the screen to English).', ticket: 'IC card or single ticket to Akihabara (秋葉原)', icCard: ic(), phrase: ASK_TICKET }),
      step({ kind: 'find_platform', title: 'Find the YELLOW Chuo-Sobu Line', detail: 'Follow signs with the yellow "JB" symbol saying "Chuo-Sobu Line (Local) for Chiba / Ochanomizu". Do not take the ORANGE Chuo Rapid line — it skips Akihabara.', line: LINES.JB, platform: U(null, PLATFORM_NOTE), direction: U('for Chiba / Ochanomizu (千葉・御茶ノ水方面)'), signs: [{ en: 'Chuo-Sobu Line (Local)', ja: '中央・総武線各駅停車' }, { en: 'for Chiba', ja: '千葉方面' }] }),
      step({ kind: 'board', title: 'Board the yellow train toward Chiba', detail: 'Any yellow-striped train heading toward Chiba stops at Akihabara. All trains on this line are local (各駅停車).', line: LINES.JB, trainType: U('Local (各駅停車)'), departTime: U(null, TIME_NOTE), station: st('Shinjuku', 'JB10') }),
      step({ kind: 'ride', title: 'Ride 9 stops to Akihabara (JB19)', detail: 'Stay on for 9 stops: Yoyogi, Sendagaya, Shinanomachi, Yotsuya, Ichigaya, Iidabashi, Suidobashi, Ochanomizu, then Akihabara. Screens above the doors show the next station in English.', line: LINES.JB, stops: U(9), toStation: st('Akihabara', 'JB19'), durationMin: 17 }),
      step({ kind: 'exit_station', title: 'Get off at Akihabara, take the Electric Town Exit', detail: 'Go down the stairs or elevator and follow signs for "Electric Town Exit" — that is the main shopping area.', station: st('Akihabara', 'JB19'), exit: U('Electric Town Exit (電気街口)'), signs: [{ en: 'Electric Town Exit', ja: '電気街口' }], phrase: ASK_EXIT }),
      step({ kind: 'arrive', title: 'You have arrived in Akihabara', detail: 'Electronics, anime and game shops are straight ahead on Chuo-dori.' }),
    ],
  }),
];

// ---------- Haneda Airport → Shibuya ----------
const hanedaShibuya: JourneyOption[] = [
  common({
    id: 'hnd-sby-kk-jy',
    label: 'Keikyu Line + JR Yamanote Line',
    summary: 'Red Keikyu train to Shinagawa, then the green Yamanote Line. Fast and cheap; one transfer.',
    mode: 'transit',
    durationMin: U(40, 'Typical door-to-door time including the transfer.'),
    fareJpy: U(550, 'Approximate combined IC fare.'),
    walkM: U(600),
    transfers: { value: 1, verified: false },
    luggageScore: 3,
    stepFree: U(true, 'Elevators exist at all three stations; the Shinagawa transfer is long.'),
    tags: ['fastest', 'cheapest', 'wheelchair'],
    lines: [LINES.KK, LINES.JY],
    from: { name: 'Haneda Airport Terminal 3', coord: st('Haneda Airport Terminal 3').coord },
    to: { name: 'Shibuya Station', coord: st('Shibuya').coord },
    steps: [
      step({ kind: 'walk', title: 'Follow the red "Keikyu Line" signs', detail: 'From arrivals, follow the red Keikyu signs. (If you landed at Terminal 1 or 2, the Keikyu station is between them — station KK17.)', station: st('Haneda Airport Terminal 3'), signs: [{ en: 'Keikyu Line', ja: '京急線' }] }),
      step({ kind: 'ticket', title: 'Tap your IC card, or buy one here', detail: 'You can buy a Suica/PASMO card or a ticket at the Keikyu machines. A single ticket to Shibuya can be bought as a transfer ticket — or just use an IC card for the whole trip.', icCard: ic(), ticket: 'IC card recommended (covers both lines)', phrase: ASK_TICKET }),
      step({ kind: 'find_platform', title: 'Platform toward Shinagawa', detail: 'Choose the platform with signs for "Shinagawa / Sengakuji". Trains toward Yokohama go the wrong way.', line: LINES.KK, platform: U(null, PLATFORM_NOTE), direction: U('for Shinagawa (品川方面)'), signs: [{ en: 'for Shinagawa', ja: '品川方面' }] }),
      step({ kind: 'board', title: 'Board a train to Shinagawa', detail: 'Airport Limited Express (エアポート快特) is fastest. Check the screen says it stops at Shinagawa (most do).', line: LINES.KK, trainType: U('Airport Limited Express (エアポート快特) or Limited Express'), departTime: U(null, TIME_NOTE) }),
      step({ kind: 'ride', title: 'Ride to Shinagawa (KK01)', detail: 'About 15 minutes. Get off at Shinagawa.', line: LINES.KK, toStation: st('Shinagawa', 'KK01'), stops: U(null, 'Depends on train type'), durationMin: 15 }),
      step({ kind: 'transfer', title: 'Transfer to the JR lines', detail: 'Follow green "JR Lines" signs through the Keikyu–JR transfer gate. Tap your IC card again at the transfer gate.', station: st('Shinagawa'), signs: [{ en: 'Transfer to JR Lines', ja: 'JR線乗り換え' }], phrase: ASK_PLATFORM }),
      step({ kind: 'find_platform', title: 'Green Yamanote Line, for Shibuya / Shinjuku', detail: 'Look for the green "JY" symbol and "Yamanote Line for Shibuya / Shinjuku" (Outer loop, 外回り).', line: LINES.JY, platform: U(null, PLATFORM_NOTE), direction: U('for Shibuya / Shinjuku (渋谷・新宿方面)'), signs: [{ en: 'Yamanote Line', ja: '山手線' }, { en: 'for Shibuya・Shinjuku', ja: '渋谷・新宿方面' }] }),
      step({ kind: 'ride', title: 'Ride 5 stops to Shibuya (JY20)', detail: 'Osaki, Gotanda, Meguro, Ebisu, then Shibuya. About 13 minutes.', line: LINES.JY, stops: U(5), toStation: st('Shibuya'), durationMin: 13 }),
      step({ kind: 'exit_station', title: 'Exit at Shibuya — Hachiko Exit for the crossing', detail: 'Shibuya Station is big. For the famous Scramble Crossing, follow "Hachiko Exit".', station: st('Shibuya'), exit: U('Hachiko Exit (ハチ公口)'), signs: [{ en: 'Hachiko Exit', ja: 'ハチ公口' }], phrase: ASK_EXIT }),
      step({ kind: 'arrive', title: 'You have arrived in Shibuya', detail: 'If you are heading to a hotel, use "Take Me Home" to get walking directions from here.' }),
    ],
  }),
  common({
    id: 'hnd-sby-bus',
    label: 'Airport Limousine Bus — direct',
    summary: 'Staff load your suitcase; one seat all the way. Best with heavy luggage.',
    mode: 'bus',
    durationMin: U(50, 'Traffic dependent. Allow extra time at rush hour.'),
    fareJpy: U(1300, 'Approximate. Buy at the bus counter in arrivals.'),
    walkM: U(200),
    transfers: { value: 0, verified: false },
    luggageScore: 5,
    stepFree: U(false, 'Buses have steps; tell staff if you need help — some services are accessible.'),
    tags: ['easiest', 'luggage', 'fewest_transfers', 'least_walking'],
    lines: [LINES.BUS],
    from: { name: 'Haneda Airport', coord: st('Haneda Airport Terminal 3').coord },
    to: { name: 'Shibuya (Mark City / Shibuya Excel Hotel stop)', coord: st('Shibuya').coord },
    steps: [
      step({ kind: 'ticket', title: 'Buy a bus ticket at the Limousine counter', detail: 'In the arrivals hall, find the "Airport Limousine" ticket counter. Ask for Shibuya; staff will tell you the bus stop number and time.', ticket: 'Airport Limousine ticket to Shibuya', icCard: U(true, 'Many counters and buses accept IC cards and credit cards — not verified for every route.'), phrase: { en: 'One ticket to Shibuya, please.', ja: '渋谷まで一枚お願いします。', romaji: 'Shibuya made ichi-mai onegai shimasu.' } }),
      step({ kind: 'bus', title: 'Wait at the bus stop number on your ticket', detail: 'Show your ticket to the staff. They tag and load your suitcase and give you a claim tag — keep it.', departTime: U(null, 'Departure time is printed on your ticket.') }),
      step({ kind: 'ride', title: 'Ride to Shibuya', detail: 'Announcements are in English. Shibuya stops are typically near Shibuya Mark City / Shibuya Excel Hotel Tokyu.', line: LINES.BUS, durationMin: 50 }),
      step({ kind: 'arrive', title: 'Collect your suitcase with the claim tag', detail: 'You are at Shibuya Station area. Use "Take Me Home" for walking directions.' }),
    ],
  }),
];

// ---------- Narita Airport → Haneda Airport (Ota City) ----------
const naritaHaneda: JourneyOption[] = [
  common({
    id: 'nrt-hnd-bus',
    label: 'Airport Limousine Bus — direct',
    summary: 'Direct airport-to-airport bus. Luggage loaded for you. Easiest option.',
    mode: 'bus',
    durationMin: U(85, 'Traffic dependent; can exceed 2 hours at peak times.'),
    fareJpy: U(3600, 'Approximate. Buy at the bus counter.'),
    walkM: U(200),
    transfers: { value: 0, verified: false },
    luggageScore: 5,
    stepFree: U(false, 'Buses have steps.'),
    tags: ['easiest', 'luggage', 'fewest_transfers', 'least_walking'],
    lines: [LINES.BUS],
    from: { name: 'Narita Airport', coord: st('Narita Airport Terminal 1').coord },
    to: { name: 'Haneda Airport (Ota City)', coord: st('Haneda Airport Terminal 1·2').coord },
    steps: [
      step({ kind: 'ticket', title: 'Buy a bus ticket to Haneda', detail: 'In arrivals, find the "Airport Limousine" or "Bus Tickets" counter. Say which Haneda terminal you need (1, 2 or 3 — check your airline).', ticket: 'Airport bus ticket to Haneda Airport', phrase: { en: 'One ticket to Haneda Airport, please.', ja: '羽田空港まで一枚お願いします。', romaji: 'Haneda kuukou made ichi-mai onegai shimasu.' } }),
      step({ kind: 'bus', title: 'Go to the bus stop on your ticket', detail: 'Staff will load your suitcase and give you a claim tag.', departTime: U(null, 'Departure time is printed on your ticket.') }),
      step({ kind: 'ride', title: 'Ride to Haneda — listen for your terminal', detail: 'The bus stops at each Haneda terminal. Announcements are in English.', line: LINES.BUS, durationMin: 85 }),
      step({ kind: 'arrive', title: 'Arrive at Haneda Airport', detail: 'Collect your suitcase with the claim tag and check the departures board for your check-in counter.' }),
    ],
  }),
  common({
    id: 'nrt-hnd-rail',
    label: 'Keisei / Toei Asakusa / Keikyu (Access Express through-train)',
    summary: 'Cheaper train. Some "Access Express" trains run straight through to Haneda; otherwise one transfer.',
    mode: 'transit',
    durationMin: U(100),
    fareJpy: U(1900, 'Approximate IC fare.'),
    walkM: U(500),
    transfers: { value: 1, verified: false, note: '0 if you catch a through-train to Haneda.' },
    luggageScore: 2,
    stepFree: U(true, 'Elevators available; transfers at Sengakuji are tight with big bags.'),
    tags: ['cheapest', 'wheelchair', 'fastest'],
    lines: [LINES.KS, LINES.A, LINES.KK],
    from: { name: 'Narita Airport Station', coord: st('Narita Airport Terminal 1').coord },
    to: { name: 'Haneda Airport Station', coord: st('Haneda Airport Terminal 1·2').coord },
    steps: [
      step({ kind: 'enter_station', title: 'Go down to the Keisei railway station', detail: 'From arrivals, follow "Railways" signs down to the Keisei Line (blue). Not the JR Narita Express.', station: st('Narita Airport Terminal 1'), signs: [{ en: 'Keisei Line', ja: '京成線' }] }),
      step({ kind: 'ticket', title: 'Use an IC card or buy a ticket to Haneda Airport', detail: 'Keisei machines sell tickets through to Haneda. An IC card works for the whole trip.', icCard: ic(), ticket: 'Ticket to Haneda Airport (羽田空港)', phrase: ASK_TICKET }),
      step({ kind: 'board', title: 'Board an "Access Express" (アクセス特急)', detail: 'Look for an Access Express showing "Haneda Airport" (羽田空港) as destination — it runs straight through. If it shows another destination, ride it to Sengakuji and change.', line: LINES.KS, trainType: U('Access Express (アクセス特急)'), departTime: U(null, TIME_NOTE), platform: U(null, PLATFORM_NOTE), direction: U('for Haneda Airport or Oshiage / Sengakuji') }),
      step({ kind: 'transfer', title: 'If needed: change at Sengakuji (A07) toward Haneda', detail: 'At Sengakuji, cross to the Keikyu train toward Haneda Airport (羽田空港方面). Usually same or opposite platform.', station: { en: 'Sengakuji', ja: '泉岳寺', code: 'A07' }, direction: U('for Haneda Airport (羽田空港方面)'), signs: [{ en: 'for Haneda Airport', ja: '羽田空港方面' }] }),
      step({ kind: 'ride', title: 'Ride to Haneda Airport (KK17 or KK16)', detail: 'Get off at Terminal 1·2 (KK17) or Terminal 3 (KK16) depending on your flight.', line: LINES.KK, toStation: st('Haneda Airport Terminal 1·2') }),
      step({ kind: 'arrive', title: 'Arrive at Haneda Airport', detail: 'Follow signs to your terminal\'s departure level.' }),
    ],
  }),
];

// ---------- Tokyo → Osaka (Shinkansen) ----------
const tokyoOsaka: JourneyOption[] = [
  common({
    id: 'tyo-osa-nozomi',
    label: 'Tokaido Shinkansen "Nozomi" + JR Kyoto Line',
    summary: 'Bullet train to Shin-Osaka (~2.5 h), then one stop to Osaka.',
    mode: 'transit',
    durationMin: U(160),
    fareJpy: U(14700, 'Approximate reserved-seat fare (ordinary season).'),
    walkM: U(700),
    transfers: { value: 1, verified: false },
    luggageScore: 4,
    stepFree: U(true, 'Elevators at Tokyo and Shin-Osaka; request assistance when booking.'),
    tags: ['easiest', 'fastest', 'fewest_transfers', 'luggage', 'wheelchair', 'least_walking', 'cheapest'],
    lines: [LINES.SHINKANSEN, LINES.JRA],
    from: { name: 'Tokyo Station', coord: st('Tokyo').coord },
    to: { name: 'Osaka Station', coord: st('Osaka').coord },
    steps: [
      step({ kind: 'ticket', title: 'Get a Shinkansen ticket', detail: 'Buy at a red/green JR ticket machine (English menu) or a JR ticket office, or online (smartEX). Your normal IC card balance alone does not cover the Shinkansen. Choose "reserved" for a guaranteed seat.', ticket: 'Tokaido Shinkansen ticket Tokyo → Shin-Osaka (+ base fare)', icCard: { value: false, verified: false, note: 'IC card only works if linked to a smartEX booking.' }, phrase: { en: 'A reserved seat on the next Nozomi to Shin-Osaka, please.', ja: '次ののぞみ、新大阪まで指定席をお願いします。', romaji: 'Tsugi no Nozomi, Shin-Osaka made shitei-seki o onegai shimasu.' } }),
      step({ kind: 'info', title: 'Big suitcase? You may need a reserved oversized-baggage seat', detail: 'On the Tokaido Shinkansen, bags with total dimensions over 160 cm need a seat with an oversized-baggage area reserved in advance.' }),
      step({ kind: 'find_platform', title: 'Go through the Shinkansen gates to the Tokaido Shinkansen', detail: 'Follow the blue "Tokaido Shinkansen" signs (not Tohoku/Hokuriku Shinkansen — those go north). Your ticket shows the car and seat number.', station: st('Tokyo', null), line: LINES.SHINKANSEN, platform: U('Tracks 14–19', 'Tokaido Shinkansen uses tracks 14–19 at Tokyo; your exact track is on the departure board.'), signs: [{ en: 'Tokaido Shinkansen', ja: '東海道新幹線' }] }),
      step({ kind: 'board', title: 'Board your Nozomi at your car number', detail: 'Stand at the marked car number on the platform floor. Reserved and non-reserved cars are different — check your ticket.', line: LINES.SHINKANSEN, trainType: U('Nozomi (のぞみ)'), departTime: U(null, 'Printed on your ticket.') }),
      step({ kind: 'ride', title: 'Ride to Shin-Osaka', detail: 'About 2 hours 30 minutes. Stops include Shinagawa, Shin-Yokohama, Nagoya and Kyoto. Get off at Shin-Osaka (the last stop for many trains continues to Hakata — do not stay on).', line: LINES.SHINKANSEN, toStation: st('Shin-Osaka', null), durationMin: 150 }),
      step({ kind: 'transfer', title: 'At Shin-Osaka, transfer to the JR Kyoto Line', detail: 'Go through the Shinkansen transfer gate and follow signs for "JR Kyoto Line for Osaka".', station: st('Shin-Osaka'), direction: U('for Osaka (大阪方面)'), signs: [{ en: 'JR Kyoto Line', ja: 'JR京都線' }] }),
      step({ kind: 'ride', title: 'One stop to Osaka (JR-A47)', detail: 'About 4 minutes. Any train toward Osaka/Kobe stops at Osaka.', line: LINES.JRA, stops: U(1), toStation: st('Osaka'), durationMin: 4 }),
      step({ kind: 'arrive', title: 'You have arrived at Osaka Station', detail: 'The Umeda area surrounds the station. Use "Take Me Home" to reach your hotel.' }),
    ],
  }),
];

// ---------- Osaka → Kyoto ----------
const osakaKyoto: JourneyOption[] = [
  common({
    id: 'osa-kyo-jr',
    label: 'JR Special Rapid (Kyoto Line)',
    summary: 'Fastest. Direct to Kyoto Station, the main hub for buses and trains.',
    mode: 'transit',
    durationMin: U(29),
    fareJpy: U(580, 'Approximate IC fare.'),
    walkM: U(400),
    transfers: { value: 0, verified: false },
    luggageScore: 4,
    stepFree: U(true),
    tags: ['easiest', 'fastest', 'fewest_transfers', 'least_walking', 'luggage', 'wheelchair'],
    lines: [LINES.JRA],
    from: { name: 'Osaka Station', coord: st('Osaka').coord },
    to: { name: 'Kyoto Station', coord: st('Kyoto').coord },
    steps: [
      step({ kind: 'enter_station', title: 'Enter JR Osaka Station', detail: 'Use any JR gate (Central Gate is easiest).', station: st('Osaka'), signs: [{ en: 'JR Lines', ja: 'JR線' }] }),
      step({ kind: 'ticket', title: 'Tap your IC card', detail: 'ICOCA, Suica and PASMO all work. Or buy a ticket to Kyoto at a JR machine.', icCard: ic(), ticket: 'IC card or ticket to Kyoto (京都)' }),
      step({ kind: 'find_platform', title: 'JR Kyoto Line toward Kyoto', detail: 'Follow blue "JR Kyoto Line for Kyoto" signs.', line: LINES.JRA, platform: U(null, PLATFORM_NOTE), direction: U('for Kyoto (京都方面)'), signs: [{ en: 'for Kyoto', ja: '京都方面' }] }),
      step({ kind: 'board', title: 'Board a "Special Rapid" (新快速)', detail: 'Special Rapid trains are fastest. Rapid and Local trains also reach Kyoto but take longer.', line: LINES.JRA, trainType: U('Special Rapid (新快速)'), departTime: U(null, TIME_NOTE) }),
      step({ kind: 'ride', title: 'Ride to Kyoto (JR-A31)', detail: 'About 29 minutes. Usually stops at Shin-Osaka and Takatsuki first.', line: LINES.JRA, toStation: st('Kyoto'), durationMin: 29 }),
      step({ kind: 'exit_station', title: 'Exit Kyoto Station', detail: 'Central Exit (北口/中央口) for city buses and Kyoto Tower; Hachijo Exit (八条口) for the Shinkansen side.', station: st('Kyoto'), exit: U('Central Exit (中央口)'), signs: [{ en: 'Central Exit', ja: '中央口' }] }),
      step({ kind: 'arrive', title: 'Welcome to Kyoto', detail: 'Bus terminal is right outside the Central Exit.' }),
    ],
  }),
  common({
    id: 'osa-kyo-hankyu',
    label: 'Hankyu Kyoto Line — to downtown (Kawaramachi / Gion)',
    summary: 'Cheaper, and drops you in central Kyoto near Gion. Takes a little longer.',
    mode: 'transit',
    durationMin: U(45),
    fareJpy: U(410, 'Approximate IC fare.'),
    walkM: U(600),
    transfers: { value: 0, verified: false },
    luggageScore: 3,
    stepFree: U(true),
    tags: ['cheapest'],
    lines: [LINES.HK],
    from: { name: 'Osaka-umeda (Hankyu)', coord: st('Osaka-umeda (Hankyu)').coord },
    to: { name: 'Kyoto-kawaramachi', coord: st('Kyoto-kawaramachi (Hankyu)').coord },
    steps: [
      step({ kind: 'walk', title: 'Walk to Hankyu Osaka-umeda Station', detail: 'From JR Osaka, follow maroon "Hankyu Line" signs (about 5–8 minutes).', station: st('Osaka-umeda (Hankyu)'), signs: [{ en: 'Hankyu Line', ja: '阪急線' }] }),
      step({ kind: 'ticket', title: 'Tap your IC card', detail: 'IC cards work. Or buy a ticket to Kyoto-kawaramachi.', icCard: ic() }),
      step({ kind: 'board', title: 'Board a Limited Express (特急) for Kyoto-kawaramachi', detail: 'Kyoto Line trains depart from the platforms marked "Kyoto Line".', line: LINES.HK, trainType: U('Limited Express (特急)'), platform: U(null, PLATFORM_NOTE), departTime: U(null, TIME_NOTE), direction: U('for Kyoto-kawaramachi (京都河原町方面)') }),
      step({ kind: 'ride', title: 'Ride to the last stop: Kyoto-kawaramachi', detail: 'About 43 minutes. It is the end of the line — easy to know when to get off.', line: LINES.HK, toStation: st('Kyoto-kawaramachi (Hankyu)') }),
      step({ kind: 'arrive', title: 'You are in downtown Kyoto', detail: 'Gion is a 5–10 minute walk east across the Kamo River.' }),
    ],
  }),
];

interface Scenario {
  from: string[]; // station en names that count as origin
  to: string[];
  options: JourneyOption[];
}

export const SCENARIOS: Scenario[] = [
  { from: ['Shinjuku'], to: ['Akihabara'], options: shinjukuAkihabara },
  { from: ['Haneda Airport Terminal 3', 'Haneda Airport Terminal 1·2'], to: ['Shibuya', 'Harajuku'], options: hanedaShibuya },
  { from: ['Narita Airport Terminal 1', 'Narita Airport Terminal 2·3'], to: ['Haneda Airport Terminal 1·2', 'Haneda Airport Terminal 3'], options: naritaHaneda },
  { from: ['Tokyo', 'Shinagawa'], to: ['Osaka', 'Shin-Osaka', 'Namba', 'Osaka-umeda (Hankyu)'], options: tokyoOsaka },
  { from: ['Osaka', 'Osaka-umeda (Hankyu)', 'Shin-Osaka'], to: ['Kyoto', 'Kyoto-kawaramachi (Hankyu)'], options: osakaKyoto },
];

export const DEMO_TRIPS: { label: string; from: string; to: string }[] = [
  { label: 'Narita Airport → Haneda (Ota City)', from: 'Narita Airport Terminal 1', to: 'Haneda Airport Terminal 1·2' },
  { label: 'Haneda Airport → Shibuya', from: 'Haneda Airport Terminal 3', to: 'Shibuya' },
  { label: 'Shinjuku → Akihabara', from: 'Shinjuku', to: 'Akihabara' },
  { label: 'Tokyo → Osaka by Shinkansen', from: 'Tokyo', to: 'Osaka' },
  { label: 'Osaka → Kyoto', from: 'Osaka', to: 'Kyoto' },
];

export function findScenario(fromStation: string, toStation: string): JourneyOption[] | null {
  const sc = SCENARIOS.find((s) => s.from.includes(fromStation) && s.to.includes(toStation));
  return sc ? sc.options.map((o) => ({ ...o, steps: o.steps.map((s) => ({ ...s })) })) : null;
}

export function rankOptions(opts: JourneyOption[], pref: RoutePreference): JourneyOption[] {
  const v = (m: Maybe<number>, d = 1e9) => m.value ?? d;
  const sorted = [...opts];
  switch (pref) {
    case 'fastest':
      return sorted.sort((a, b) => v(a.durationMin) - v(b.durationMin));
    case 'cheapest':
      return sorted.sort((a, b) => v(a.fareJpy) - v(b.fareJpy));
    case 'fewest_transfers':
      return sorted.sort((a, b) => v(a.transfers) - v(b.transfers) || v(a.durationMin) - v(b.durationMin));
    case 'least_walking':
      return sorted.sort((a, b) => v(a.walkM) - v(b.walkM));
    case 'luggage':
      return sorted.sort((a, b) => b.luggageScore - a.luggageScore);
    case 'wheelchair':
      return sorted.sort((a, b) => Number(b.stepFree.value === true) - Number(a.stepFree.value === true));
    case 'taxi':
      return sorted.sort((a, b) => Number(b.mode === 'taxi') - Number(a.mode === 'taxi'));
    case 'walking':
      return sorted.sort((a, b) => Number(b.mode === 'walk') - Number(a.mode === 'walk'));
    default:
      return sorted.sort(
        (a, b) =>
          Number(b.tags.includes('easiest')) - Number(a.tags.includes('easiest')) ||
          v(a.transfers) - v(b.transfers) ||
          v(a.durationMin) - v(b.durationMin),
      );
  }
}
