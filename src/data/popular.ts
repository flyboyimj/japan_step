// Curated: Japan's most-used stations for visitors, grouped by area.
// `station` must match a name in stations.ts (stationByName).
export interface PopularStop {
  station: string;
  why: string;
}
export const POPULAR_STOPS: { area: string; stops: PopularStop[] }[] = [
  {
    area: 'Tokyo',
    stops: [
      { station: 'Shinjuku', why: "World's busiest station; nightlife, Omoide Yokocho, Gyoen garden" },
      { station: 'Shibuya', why: 'Scramble Crossing, Hachiko, Shibuya Sky' },
      { station: 'Tokyo', why: 'Shinkansen hub, Imperial Palace, Marunouchi' },
      { station: 'Asakusa', why: 'Senso-ji temple, Nakamise street' },
      { station: 'Ueno', why: 'Ueno Park, museums, Ameyoko market' },
      { station: 'Akihabara', why: 'Electronics, anime and games' },
      { station: 'Harajuku', why: 'Takeshita Street, Meiji Jingu' },
      { station: 'Ginza', why: 'Shopping, department stores, dining' },
      { station: 'Ikebukuro', why: 'Sunshine City, shopping, anime' },
      { station: 'Roppongi', why: 'Roppongi Hills, art museums, nightlife' },
      { station: 'Tsukiji', why: 'Tsukiji Outer Market street food' },
      { station: 'Tokyo Skytree', why: 'Tokyo Skytree and Solamachi' },
      { station: 'Toyosu', why: 'teamLab Planets, Toyosu fish market' },
      { station: 'Odaiba-kaihinkoen', why: 'Waterfront, Rainbow Bridge views' },
      { station: 'Maihama', why: 'Tokyo Disneyland and DisneySea' },
      { station: 'Shinagawa', why: 'Shinkansen stop, Keikyu to Haneda' },
    ],
  },
  {
    area: 'Kyoto',
    stops: [
      { station: 'Kyoto', why: 'Shinkansen hub, Kyoto Tower, buses to everywhere' },
      { station: 'Fushimi-inari', why: 'Fushimi Inari: thousands of red torii gates' },
      { station: 'Gion-shijo', why: 'Gion geisha district, Yasaka Shrine' },
      { station: 'Kiyomizu-gojo', why: 'Walk up to Kiyomizu-dera' },
      { station: 'Saga-Arashiyama', why: 'Bamboo grove, Togetsukyo bridge' },
      { station: 'Kyoto-kawaramachi (Hankyu)', why: 'Nishiki Market, shopping streets' },
    ],
  },
  {
    area: 'Osaka',
    stops: [
      { station: 'Namba', why: 'Dotonbori, Glico sign, street food' },
      { station: 'Osaka', why: 'Umeda shopping, Umeda Sky Building' },
      { station: 'Shin-Osaka', why: 'Shinkansen to Tokyo, Kyoto, Hiroshima' },
      { station: 'Shinsaibashi', why: 'Shinsaibashi-suji shopping arcade' },
      { station: 'Universal City', why: 'Universal Studios Japan' },
      { station: 'Osakajokoen', why: 'Osaka Castle' },
      { station: 'Tennoji', why: 'Abeno Harukas, Shinsekai' },
    ],
  },
  {
    area: 'Day trips and other cities',
    stops: [
      { station: 'Nara', why: 'Nara Park deer, Todai-ji' },
      { station: 'Hiroshima', why: 'Peace Memorial Park, ferry to Miyajima' },
      { station: 'Yokohama', why: 'Minato Mirai, Chinatown' },
      { station: 'Hakone-Yumoto', why: 'Hot springs, views of Mt Fuji' },
      { station: 'Nikko', why: 'Toshogu shrine, mountains' },
      { station: 'Kanazawa', why: 'Kenroku-en garden, samurai district' },
      { station: 'Nagoya', why: 'Shinkansen stop, Nagoya Castle' },
      { station: 'Hakata', why: 'Fukuoka: ramen, yatai food stalls' },
      { station: 'Sapporo', why: 'Hokkaido capital, snow festival' },
    ],
  },
  {
    area: 'Airports',
    stops: [
      { station: 'Haneda Airport Terminal 3', why: 'Haneda international flights' },
      { station: 'Haneda Airport Terminal 1·2', why: 'Haneda domestic flights' },
      { station: 'Narita Airport Terminal 1', why: 'Narita Terminal 1' },
      { station: 'Narita Airport Terminal 2·3', why: 'Narita Terminals 2 and 3' },
      { station: 'Kansai Airport', why: 'Kansai International (Osaka)' },
    ],
  },
];
