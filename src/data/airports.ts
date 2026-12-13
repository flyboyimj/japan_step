// Airport guides. Reference information reviewed December 2026.
// Counter locations and services change — the UI shows a "confirm on site"
// notice and links to each airport's official site.

export interface AirportSection {
  id: string;
  title: string;
  icon: string;
  steps: string[];
  phrase?: { en: string; ja: string; romaji: string };
}

export interface AirportGuide {
  code: string;
  name: string;
  ja: string;
  city: string;
  officialUrl: string;
  terminals: string;
  sections: AirportSection[];
  toCity: { name: string; detail: string; luggage: 1 | 2 | 3 | 4 | 5; approxMin: string; approxYen: string }[];
}

const ARRIVAL_COMMON: AirportSection[] = [
  {
    id: 'arrive',
    title: 'Arrival & Immigration',
    icon: '🛂',
    steps: [
      'Before landing: fill in Visit Japan Web (vjw-lp.digital.go.jp) and keep the QR codes on screen — it speeds up immigration and customs.',
      'Follow "Arrivals / Immigration" (到着 / 入国審査) signs. Join the line for "Foreign Passports".',
      'Have your passport ready. Fingerprints and a photo are taken at the booth.',
      'Your landing permission sticker / stamp goes in your passport — keep it; tax-free shopping needs your passport.',
    ],
    phrase: { en: 'I am here for sightseeing.', ja: '観光です。', romaji: 'Kankou desu.' },
  },
  {
    id: 'bags',
    title: 'Baggage Claim',
    icon: '🧳',
    steps: [
      'Find your flight number on the screens to see the carousel number.',
      'Free luggage carts are available.',
      'Missing bag? Go to your airline\'s Lost & Found / Baggage Service counter before leaving the baggage hall.',
    ],
    phrase: { en: 'My suitcase did not arrive.', ja: 'スーツケースが届きませんでした。', romaji: 'Suutsukeesu ga todokimasen deshita.' },
  },
  {
    id: 'customs',
    title: 'Customs',
    icon: '🛃',
    steps: [
      'Use the electronic declaration gates with your Visit Japan Web customs QR code, or hand in a paper form.',
      'Most tourists go through the green "Nothing to declare" lane.',
      'Some foods and medicines are restricted — declare them if unsure.',
    ],
  },
  {
    id: 'money',
    title: 'Cash & Currency Exchange',
    icon: '💴',
    steps: [
      'Exchange counters are in the arrivals hall — rates at the airport are usually slightly worse than in the city.',
      'ATMs: 7-Bank (Seven Bank) and Japan Post ATMs accept most foreign cards and have English menus.',
      'Carry some cash (¥10,000–20,000): small restaurants, shrines and some buses are cash-only.',
    ],
  },
  {
    id: 'sim',
    title: 'SIM cards & eSIM',
    icon: '📶',
    steps: [
      'Easiest: buy and install a Japan eSIM before you fly, then switch it on after landing.',
      'Physical SIMs and pocket Wi-Fi rentals are sold at counters and vending machines in arrivals.',
      'Check your phone is unlocked and supports eSIM before buying.',
    ],
  },
  {
    id: 'ic',
    title: 'IC Cards (Suica / PASMO / ICOCA)',
    icon: '💳',
    steps: [
      'iPhone: add Suica, PASMO or ICOCA in Apple Wallet and top up with your card — no physical card needed.',
      'Most Android phones sold outside Japan cannot use mobile Suica — buy a physical card instead.',
      'Physical tourist cards (e.g. Welcome Suica) and standard cards are sold at station machines and service centres; availability has varied in recent years.',
      'Top up ("Charge" / チャージ) with cash at any station ticket machine or convenience store.',
    ],
    phrase: { en: 'I would like to buy an IC card.', ja: 'ICカードを買いたいです。', romaji: 'IC kaado o kaitai desu.' },
  },
];

const DEPART_COMMON: AirportSection = {
  id: 'depart',
  title: 'Returning to the Airport',
  icon: '🛫',
  steps: [
    'Check which terminal your airline uses — this matters at Narita (T1/T2/T3), Haneda (T1/T2/T3) and Kansai (T1/T2).',
    'Arrive at least 2–3 hours before international flights.',
    'Have tax-free purchases sealed and ready; customs may ask to see them.',
    'Leftover IC card balance can be spent at airport shops.',
  ],
};

export const AIRPORTS: AirportGuide[] = [
  {
    code: 'NRT',
    name: 'Narita International Airport',
    ja: '成田国際空港',
    city: 'Tokyo (60 km east)',
    officialUrl: 'https://www.narita-airport.jp/en/',
    terminals: 'Terminal 1, Terminal 2, Terminal 3 (low-cost carriers; no railway station — walk or take the free shuttle bus to Terminal 2).',
    sections: [
      ...ARRIVAL_COMMON,
      {
        id: 'trains',
        title: 'Trains from Narita',
        icon: '🚆',
        steps: [
          'Railway stations are under Terminal 1 (Narita Airport Sta.) and Terminal 2 (Airport Terminal 2 Sta.). Follow "Railways" (鉄道).',
          'Keisei Skyliner — fastest to Ueno / Nippori (reserved seats, about 40 min to Nippori).',
          'JR Narita Express (N\'EX) — reserved seats to Tokyo, Shinagawa, Shibuya, Shinjuku. Good with luggage.',
          'Keisei Access Express / Main Line — cheapest; slower; some continue to Asakusa, Tokyo-area subway and Haneda.',
        ],
      },
      {
        id: 'bus',
        title: 'Buses from Narita',
        icon: '🚌',
        steps: [
          'Airport Limousine buses go to major hotels and stations — staff load your luggage.',
          'Low-cost buses run to Tokyo Station / Ginza.',
          'Buy tickets at the bus counters in the arrivals lobby.',
        ],
      },
      DEPART_COMMON,
    ],
    toCity: [
      { name: 'Keisei Skyliner → Ueno', detail: 'Reserved seat, fast. Transfer at Ueno/Nippori.', luggage: 4, approxMin: '40–45', approxYen: '~2,600' },
      { name: 'Narita Express → Tokyo / Shinjuku', detail: 'Reserved seat, luggage racks; direct to main hubs.', luggage: 4, approxMin: '55–80', approxYen: '~3,000–3,300' },
      { name: 'Airport Limousine Bus → hotels', detail: 'Luggage loaded for you; traffic dependent.', luggage: 5, approxMin: '75–120', approxYen: '~3,000–3,600' },
      { name: 'Keisei Access Express → Asakusa / Haneda', detail: 'Cheapest train; can be crowded with bags.', luggage: 2, approxMin: '60–100', approxYen: '~1,300–1,900' },
    ],
  },
  {
    code: 'HND',
    name: 'Tokyo Haneda Airport',
    ja: '羽田空港',
    city: 'Tokyo (Ota City, 15 km south)',
    officialUrl: 'https://tokyo-haneda.com/en/',
    terminals: 'Terminal 1 (mostly JAL domestic), Terminal 2 (ANA domestic and some international), Terminal 3 (international).',
    sections: [
      ...ARRIVAL_COMMON,
      {
        id: 'trains',
        title: 'Trains from Haneda',
        icon: '🚆',
        steps: [
          'Keikyu Line (red) — to Shinagawa (JR transfer), Yokohama, and through to the Asakusa subway line.',
          'Tokyo Monorail (blue) — to Hamamatsucho (JR Yamanote transfer).',
          'Terminal 3 stations: Keikyu KK16 / Monorail. Terminal 1·2: Keikyu KK17 / Monorail.',
        ],
      },
      {
        id: 'bus',
        title: 'Buses from Haneda',
        icon: '🚌',
        steps: ['Airport Limousine buses go to Shibuya, Shinjuku, Tokyo Station and many hotels.', 'Free shuttle buses connect Terminals 1, 2 and 3.'],
      },
      DEPART_COMMON,
    ],
    toCity: [
      { name: 'Keikyu + JR Yamanote → Shibuya / Shinjuku', detail: 'Fast and cheap; one transfer at Shinagawa.', luggage: 3, approxMin: '35–45', approxYen: '~550' },
      { name: 'Tokyo Monorail → Hamamatsucho', detail: 'Transfer to JR Yamanote Line.', luggage: 3, approxMin: '15–20', approxYen: '~500' },
      { name: 'Airport Limousine Bus', detail: 'Direct to hotels and big stations.', luggage: 5, approxMin: '30–70', approxYen: '~1,000–1,500' },
      { name: 'Taxi', detail: 'Fixed-fare taxis to central Tokyo zones are available.', luggage: 5, approxMin: '25–50', approxYen: '~7,000–12,000' },
    ],
  },
  {
    code: 'KIX',
    name: 'Kansai International Airport',
    ja: '関西国際空港',
    city: 'Osaka (50 km south-west)',
    officialUrl: 'https://www.kansai-airport.or.jp/en/',
    terminals: 'Terminal 1 (most airlines) and Terminal 2 (low-cost carriers; free shuttle bus to Terminal 1).',
    sections: [
      ...ARRIVAL_COMMON,
      {
        id: 'trains',
        title: 'Trains from Kansai Airport',
        icon: '🚆',
        steps: [
          'The station is across the bridge from Terminal 1 (2F). JR is on the left/blue side, Nankai on the right/red side.',
          'JR Limited Express "Haruka" — to Tennoji, Shin-Osaka and Kyoto. Reserved/unreserved seats.',
          'Nankai "rapi:t" — to Namba (central Osaka, Dotonbori).',
          'JR Kansai Airport Rapid — cheaper, to Tennoji and Osaka Station.',
        ],
      },
      { id: 'bus', title: 'Buses', icon: '🚌', steps: ['Airport Limousine buses run to Osaka, Kyoto, Kobe and Nara.'] },
      DEPART_COMMON,
    ],
    toCity: [
      { name: 'Nankai rapi:t → Namba', detail: 'Reserved seats; central Osaka.', luggage: 4, approxMin: '35–40', approxYen: '~1,500' },
      { name: 'JR Haruka → Kyoto', detail: 'Direct to Kyoto; luggage space.', luggage: 4, approxMin: '75–80', approxYen: '~3,000–3,600' },
      { name: 'JR Kansai Airport Rapid → Osaka', detail: 'Cheapest; commuter train.', luggage: 2, approxMin: '65–70', approxYen: '~1,200' },
      { name: 'Limousine Bus → Kyoto Station', detail: 'Luggage loaded for you.', luggage: 5, approxMin: '90', approxYen: '~2,600–2,800' },
    ],
  },
];
