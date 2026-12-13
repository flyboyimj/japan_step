// Travel guides: money, transport cards, etiquette, emergency.
// Reference content — reviewed December 2026. Always available offline.

export interface GuideTopic {
  id: string;
  title: string;
  icon: string;
  body: string[];
  context?: string[]; // when to surface this tip
}

export const MONEY_GUIDES: GuideTopic[] = [
  {
    id: 'ic',
    title: 'Suica, PASMO & ICOCA',
    icon: '💳',
    body: [
      'Rechargeable IC cards you tap at ticket gates. Suica (JR East) and PASMO (Tokyo) and ICOCA (JR West, Osaka/Kyoto) all work on nearly every train, subway and bus in major cities — interchangeably.',
      'They also pay at convenience stores, vending machines and many shops.',
      'iPhone: add one in Apple Wallet. Most foreign Android phones can\'t — buy a physical card.',
      'Card balance does not cover Shinkansen or limited-express surcharges.',
    ],
    context: ['ticket', 'enter_station'],
  },
  {
    id: 'tickets',
    title: 'Buying a train ticket',
    icon: '🎫',
    body: [
      'Find your destination on the fare map above the machines; the number next to it is the fare.',
      'Tap "English" on the machine, choose the fare (or destination) and pay cash.',
      'Not sure of the fare? Buy the cheapest ticket and pay the difference at the "Fare Adjustment" (精算機) machine before you exit.',
    ],
    context: ['ticket'],
  },
  {
    id: 'recharge',
    title: 'Recharging an IC card',
    icon: '🔄',
    body: ['At a ticket machine choose "Charge" (チャージ), insert the card, pick an amount, pay in cash.', 'Convenience store cashiers can also top up — say "Chaaji onegai shimasu".', 'Apple Wallet cards top up from your credit card in the Wallet app.'],
  },
  {
    id: 'shinkansen',
    title: 'Shinkansen (bullet train) tickets',
    icon: '🚄',
    body: [
      'A Shinkansen trip needs the base fare + a Shinkansen supplement — machines sell both on one ticket.',
      'Reserved (指定席) = guaranteed seat. Non-reserved (自由席) = cheaper, first come first served, specific cars only.',
      'Green Car (グリーン車) = first class.',
      'Tokaido/Sanyo Shinkansen: suitcases over 160 cm total need a seat with an oversized-baggage area reserved in advance.',
      'Japan Rail Pass holders: the pass covers most trains; Nozomi/Mizuho need an extra ticket.',
    ],
  },
  {
    id: 'traintypes',
    title: 'Local, Rapid, Express, Limited Express',
    icon: '🚆',
    body: [
      'Local (各駅停車 / 普通): stops at every station.',
      'Rapid (快速) / Express (急行): skips some stations — check your stop is shown before boarding.',
      'Special Rapid (新快速) / Commuter Rapid: skips more stations. Usually no extra fee.',
      'Limited Express (特急): fastest; on JR usually needs an extra limited-express ticket. On private railways (Keikyu, Hankyu) often no extra fee.',
    ],
    context: ['board', 'find_platform'],
  },
  {
    id: 'atm',
    title: 'Using Japanese ATMs',
    icon: '🏧',
    body: [
      '7-Eleven (Seven Bank) ATMs and Japan Post ATMs accept most foreign Visa/Mastercard/Amex/UnionPay cards and have English.',
      'Many bank ATMs do not accept foreign cards. Some ATMs close at night.',
      'If asked, decline the ATM\'s own currency conversion and choose to be charged in yen — it\'s usually cheaper.',
    ],
  },
  {
    id: 'pay',
    title: 'Cash or card?',
    icon: '💴',
    body: [
      'Cards and IC cards are widely accepted in cities, chains, hotels and department stores.',
      'Carry cash for small restaurants, temples, shrines, markets and rural buses.',
      'Place money or cards on the small tray at the register instead of handing it over.',
      'Tax-free shopping: show your passport at participating stores for purchases over ¥5,000.',
    ],
  },
];

export const ETIQUETTE: GuideTopic[] = [
  { id: 'train', title: 'On trains', icon: '🚃', body: ['Keep phone calls off; set your phone to silent.', 'Talk quietly. Don\'t eat on local trains (Shinkansen is fine).', 'Priority seats are for elderly, pregnant and disabled passengers.', 'Wear backpacks on your front in crowded trains.', 'Let passengers off first; queue at the marked lines on the platform.'], context: ['board', 'ride'] },
  { id: 'escalator', title: 'Escalators', icon: '↕️', body: ['Tokyo: stand on the LEFT. Osaka: stand on the RIGHT.', 'Officially, everyone is now asked to stand still on both sides and not walk.'], context: ['find_platform', 'transfer', 'exit_station'] },
  { id: 'restaurant', title: 'Restaurants', icon: '🍜', body: ['Wait to be seated. Some places use a ticket machine (食券) at the entrance — buy first, hand the ticket to staff.', 'Slurping noodles is fine.', 'Don\'t stick chopsticks upright in rice or pass food chopstick-to-chopstick.', 'Pay at the register by the door, not at the table.'] },
  { id: 'tipping', title: 'Tipping', icon: '🙅', body: ['Don\'t tip. It can cause confusion; staff may chase you to return it.', 'Excellent service is simply thanked: "Arigatou gozaimashita."'] },
  { id: 'paying', title: 'Paying for purchases', icon: '🧾', body: ['Use the cash tray at the register.', 'Prices may show tax-inclusive (税込) or tax-excluded (税抜) amounts.'] },
  { id: 'temple', title: 'Temples & shrines', icon: '⛩️', body: ['Bow at the torii gate; walk on the side of the path, not the centre.', 'Purify hands and mouth at the water basin (don\'t drink from the ladle).', 'Shrine prayer: toss a coin, bow twice, clap twice, bow once.', 'No photos where signs say 撮影禁止.'] },
  { id: 'onsen', title: 'Public baths (onsen / sento)', icon: '♨️', body: ['Wash and rinse thoroughly at the shower stations before entering the bath.', 'No swimsuits; small towel stays out of the water.', 'Tattoos may be refused at some baths — check first or look for tattoo-friendly places.'] },
  { id: 'trash', title: 'Trash', icon: '🗑️', body: ['Public bins are rare. Carry a small bag for your rubbish.', 'Convenience stores and stations have bins — sort into burnable, plastic bottles (PET) and cans.'] },
  { id: 'restroom', title: 'Public restrooms', icon: '🚻', body: ['Stations, convenience stores and department stores have free restrooms.', 'Toilet buttons: 流す/大/小 = flush; 止 = stop; おしり = bidet. Some have a sound button (音姫).', 'Use the separate toilet slippers if provided, and leave them at the door.'] },
  { id: 'smoking', title: 'Smoking', icon: '🚭', body: ['Smoking on streets is banned in many city areas (e.g. much of central Tokyo). Use designated smoking areas (喫煙所).', 'Most restaurants are non-smoking.'] },
  { id: 'customs', title: 'Common customs', icon: '🙇', body: ['A small bow is a polite greeting.', 'Remove shoes where you see a raised step at entrances (homes, ryokan, some restaurants).', 'Don\'t walk while eating in busy streets.', 'Queue patiently everywhere.'] },
];

export const EMERGENCY = {
  numbers: [
    { label: 'Police', number: '110', ja: '警察', note: 'Crime, accidents, lost property reports.' },
    { label: 'Ambulance & Fire', number: '119', ja: '救急・消防', note: 'Say "Kyuukyuu desu" (ambulance) or "Kaji desu" (fire).' },
    { label: 'Japan Visitor Hotline (24h, English)', number: '050-3816-2787', ja: 'JNTO訪日外国人ホットライン', note: 'Tourist help in English, 24/7, including disasters.' },
    { label: 'Tokyo Police English Line', number: '03-3501-0110', ja: '警視庁 外国語相談', note: 'Non-emergency, weekdays during office hours.' },
    { label: 'AMDA Medical Info Center', number: '03-6233-9266', ja: 'AMDA国際医療情報センター', note: 'Finds hospitals with foreign-language staff.' },
  ],
  embassies: [
    { country: 'United States', phone: '03-3224-5000', address: '1-10-5 Akasaka, Minato-ku, Tokyo', addressJa: '東京都港区赤坂1-10-5', url: 'https://jp.usembassy.gov/' },
    { country: 'United Kingdom', phone: '03-5211-1100', address: '1 Ichibancho, Chiyoda-ku, Tokyo', addressJa: '東京都千代田区一番町1', url: 'https://www.gov.uk/world/japan' },
    { country: 'Canada', phone: '03-5412-6200', address: '7-3-38 Akasaka, Minato-ku, Tokyo', addressJa: '東京都港区赤坂7-3-38', url: 'https://www.international.gc.ca/country-pays/japan-japon/' },
    { country: 'Australia', phone: '03-5232-4111', address: '2-1-14 Mita, Minato-ku, Tokyo', addressJa: '東京都港区三田2-1-14', url: 'https://japan.embassy.gov.au/' },
  ],
  guides: [
    {
      id: 'passport',
      title: 'Lost passport',
      icon: '🛂',
      body: ['Report the loss at the nearest police box (交番 koban) and get a loss report certificate (遺失届受理番号).', 'Contact your embassy to issue an emergency passport.', 'Before leaving Japan you may also need to visit the Immigration Bureau.'],
    },
    {
      id: 'luggage',
      title: 'Lost luggage / items',
      icon: '🧳',
      body: ['Airline bag not arrived: report at the airline baggage counter before leaving the baggage hall.', 'Left something on a train: tell station staff immediately with train time, car number and direction. Items are often returned.', 'Lost in the city: report at a koban. Tokyo Lost & Found Center handles items in Tokyo.'],
    },
    {
      id: 'quake',
      title: 'Earthquake safety',
      icon: '🌏',
      body: [
        'DROP, COVER, HOLD ON: get under a sturdy table, protect your head, hold on until shaking stops.',
        'Stay away from windows, shelves and vending machines. Don\'t run outside during shaking.',
        'Near the coast after a strong quake: move to high ground immediately — a tsunami may follow. Follow "Tsunami evacuation" (津波避難) signs.',
        'On a train: hold on; trains stop automatically. Follow crew instructions.',
        'Install Japan Tourism Agency\'s "Safety tips" app for English alerts.',
      ],
    },
  ] as GuideTopic[],
  messages: [
    { en: 'Please help me. This is an emergency.', ja: '助けてください。緊急です。' },
    { en: 'Please call an ambulance.', ja: '救急車を呼んでください。' },
    { en: 'I need to go to a hospital.', ja: '病院に行きたいです。' },
    { en: 'I have been robbed.', ja: '盗まれました。' },
    { en: 'I lost my passport.', ja: 'パスポートをなくしました。' },
    { en: 'I cannot speak Japanese. Please speak slowly or use this phone.', ja: '日本語が話せません。ゆっくり話すか、このスマホを使ってください。' },
    { en: 'I have a serious allergy.', ja: '重いアレルギーがあります。' },
  ],
};
