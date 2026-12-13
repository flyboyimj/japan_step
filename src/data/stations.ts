// Offline gazetteer of major stations, lines and landmarks.
// Station numbers, names and line colours are public reference data
// (operator station-numbering schemes). Coordinates are approximate
// (station centre) and are good enough for search and rough distances only.
import type { LatLng, LineRef, StationRef } from '../lib/types';

export const LINES: Record<string, LineRef> = {
  JY: { name: 'JR Yamanote Line', ja: 'JR山手線', color: '#80C241', symbol: 'JY', operator: 'JR East' },
  JB: { name: 'JR Chuo-Sobu Line (Local)', ja: 'JR中央・総武線各駅停車', color: '#FFD400', symbol: 'JB', operator: 'JR East' },
  JC: { name: 'JR Chuo Line (Rapid)', ja: 'JR中央線快速', color: '#F15A22', symbol: 'JC', operator: 'JR East' },
  JK: { name: 'JR Keihin-Tohoku Line', ja: 'JR京浜東北線', color: '#00B2E5', symbol: 'JK', operator: 'JR East' },
  JO: { name: 'JR Narita Express / Sobu Rapid', ja: 'JR成田エクスプレス', color: '#0067C0', symbol: 'JO', operator: 'JR East' },
  G: { name: 'Tokyo Metro Ginza Line', ja: '東京メトロ銀座線', color: '#FF9500', symbol: 'G', operator: 'Tokyo Metro' },
  M: { name: 'Tokyo Metro Marunouchi Line', ja: '東京メトロ丸ノ内線', color: '#F62E36', symbol: 'M', operator: 'Tokyo Metro' },
  H: { name: 'Tokyo Metro Hibiya Line', ja: '東京メトロ日比谷線', color: '#B5B5AC', symbol: 'H', operator: 'Tokyo Metro' },
  KK: { name: 'Keikyu Line', ja: '京急線', color: '#E8334A', symbol: 'KK', operator: 'Keikyu' },
  KS: { name: 'Keisei Line', ja: '京成線', color: '#1E50A2', symbol: 'KS', operator: 'Keisei' },
  A: { name: 'Toei Asakusa Line', ja: '都営浅草線', color: '#EC6E65', symbol: 'A', operator: 'Toei' },
  MO: { name: 'Tokyo Monorail', ja: '東京モノレール', color: '#0A64A0', symbol: 'MO', operator: 'Tokyo Monorail' },
  SHINKANSEN: { name: 'Tokaido Shinkansen', ja: '東海道新幹線', color: '#0F4C9C', symbol: '新', operator: 'JR Central' },
  JRA: { name: 'JR Kyoto Line (JR Kobe/Kyoto Line)', ja: 'JR京都線', color: '#0072BC', symbol: 'A', operator: 'JR West' },
  HK: { name: 'Hankyu Kyoto Line', ja: '阪急京都線', color: '#7A1F2B', symbol: 'HK', operator: 'Hankyu' },
  OM: { name: 'Osaka Metro Midosuji Line', ja: 'Osaka Metro御堂筋線', color: '#E5171F', symbol: 'M', operator: 'Osaka Metro' },
  BUS: { name: 'Airport Limousine Bus', ja: 'リムジンバス', color: '#3B3B3B', symbol: '🚌', operator: 'Airport Limousine' },
};

export interface StationInfo extends StationRef {
  lines: string[];
  city: string;
  aliases?: string[];
}

export const STATIONS: StationInfo[] = [
  { en: 'Tokyo', ja: '東京', code: 'JY01', lines: ['JY', 'JK', 'JC', 'M', 'SHINKANSEN'], city: 'Tokyo', coord: { lat: 35.6812, lng: 139.7671 } },
  { en: 'Shinjuku', ja: '新宿', code: 'JY17', lines: ['JY', 'JB', 'JC', 'M'], city: 'Tokyo', coord: { lat: 35.6896, lng: 139.7006 } },
  { en: 'Shibuya', ja: '渋谷', code: 'JY20', lines: ['JY', 'G'], city: 'Tokyo', coord: { lat: 35.658, lng: 139.7016 }, aliases: ['shibuya crossing', 'hachiko'] },
  { en: 'Akihabara', ja: '秋葉原', code: 'JY03', lines: ['JY', 'JB', 'JK', 'H'], city: 'Tokyo', coord: { lat: 35.6984, lng: 139.7731 }, aliases: ['akiba', 'electric town'] },
  { en: 'Shinagawa', ja: '品川', code: 'JY25', lines: ['JY', 'JK', 'KK', 'SHINKANSEN'], city: 'Tokyo', coord: { lat: 35.6285, lng: 139.7387 } },
  { en: 'Ueno', ja: '上野', code: 'JY05', lines: ['JY', 'JK', 'G', 'H'], city: 'Tokyo', coord: { lat: 35.7138, lng: 139.7773 } },
  { en: 'Ikebukuro', ja: '池袋', code: 'JY13', lines: ['JY', 'M'], city: 'Tokyo', coord: { lat: 35.7295, lng: 139.7109 } },
  { en: 'Harajuku', ja: '原宿', code: 'JY19', lines: ['JY'], city: 'Tokyo', coord: { lat: 35.6702, lng: 139.7027 }, aliases: ['takeshita street', 'meiji shrine'] },
  { en: 'Asakusa', ja: '浅草', code: 'G19', lines: ['G', 'A'], city: 'Tokyo', coord: { lat: 35.711, lng: 139.7967 }, aliases: ['sensoji', 'senso-ji'] },
  { en: 'Ginza', ja: '銀座', code: 'G09', lines: ['G', 'M', 'H'], city: 'Tokyo', coord: { lat: 35.6717, lng: 139.765 } },
  { en: 'Hamamatsucho', ja: '浜松町', code: 'JY28', lines: ['JY', 'JK', 'MO'], city: 'Tokyo', coord: { lat: 35.6553, lng: 139.7571 } },
  { en: 'Haneda Airport Terminal 1·2', ja: '羽田空港第1・第2ターミナル', code: 'KK17', lines: ['KK', 'MO'], city: 'Tokyo', coord: { lat: 35.549, lng: 139.7843 }, aliases: ['haneda', 'hnd', 'haneda airport', 'haneda terminal 1', 'haneda terminal 2', 'ota city', 'ota-ku'] },
  { en: 'Haneda Airport Terminal 3', ja: '羽田空港第3ターミナル', code: 'KK16', lines: ['KK', 'MO'], city: 'Tokyo', coord: { lat: 35.5444, lng: 139.7686 }, aliases: ['haneda terminal 3', 'haneda international'] },
  { en: 'Narita Airport Terminal 1', ja: '成田空港', code: 'KS42', lines: ['KS', 'JO'], city: 'Narita', coord: { lat: 35.7642, lng: 140.3863 }, aliases: ['narita', 'nrt', 'narita airport'] },
  { en: 'Narita Airport Terminal 2·3', ja: '空港第2ビル', code: 'KS41', lines: ['KS', 'JO'], city: 'Narita', coord: { lat: 35.773, lng: 140.3874 }, aliases: ['narita terminal 2', 'narita terminal 3'] },
  { en: 'Shin-Osaka', ja: '新大阪', code: 'JR-A46', lines: ['SHINKANSEN', 'JRA', 'OM'], city: 'Osaka', coord: { lat: 34.7334, lng: 135.5002 } },
  { en: 'Osaka', ja: '大阪', code: 'JR-A47', lines: ['JRA', 'OM'], city: 'Osaka', coord: { lat: 34.7025, lng: 135.4959 }, aliases: ['umeda', 'osaka station'] },
  { en: 'Osaka-umeda (Hankyu)', ja: '大阪梅田', code: 'HK-01', lines: ['HK'], city: 'Osaka', coord: { lat: 34.7054, lng: 135.4983 } },
  { en: 'Namba', ja: 'なんば', code: 'M20', lines: ['OM'], city: 'Osaka', coord: { lat: 34.6666, lng: 135.5011 }, aliases: ['dotonbori', 'namba'] },
  { en: 'Kyoto', ja: '京都', code: 'JR-A31', lines: ['JRA', 'SHINKANSEN'], city: 'Kyoto', coord: { lat: 34.9858, lng: 135.7588 } },
  { en: 'Kyoto-kawaramachi (Hankyu)', ja: '京都河原町', code: 'HK-86', lines: ['HK'], city: 'Kyoto', coord: { lat: 35.0038, lng: 135.769 }, aliases: ['gion', 'kawaramachi'] },
  { en: 'Kansai Airport', ja: '関西空港', code: 'JR-S47', lines: [], city: 'Osaka', coord: { lat: 34.432, lng: 135.2304 }, aliases: ['kix', 'kansai international'] },
  { en: 'Nagoya', ja: '名古屋', lines: ['SHINKANSEN'], city: 'Nagoya', coord: { lat: 34.9709, lng: 136.8815 } },
];

export interface Landmark {
  name: string;
  ja: string;
  coord: LatLng;
  nearestStation: string; // station en name
  city: string;
  aliases?: string[];
  category: string;
}

export const LANDMARKS: Landmark[] = [
  { name: 'Shibuya Scramble Crossing', ja: '渋谷スクランブル交差点', coord: { lat: 35.6595, lng: 139.7005 }, nearestStation: 'Shibuya', city: 'Tokyo', category: 'attraction', aliases: ['scramble'] },
  { name: 'Senso-ji Temple', ja: '浅草寺', coord: { lat: 35.7148, lng: 139.7967 }, nearestStation: 'Asakusa', city: 'Tokyo', category: 'temple' },
  { name: 'Tokyo Tower', ja: '東京タワー', coord: { lat: 35.6586, lng: 139.7454 }, nearestStation: 'Hamamatsucho', city: 'Tokyo', category: 'attraction' },
  { name: 'Tokyo Skytree', ja: '東京スカイツリー', coord: { lat: 35.7101, lng: 139.8107 }, nearestStation: 'Asakusa', city: 'Tokyo', category: 'attraction' },
  { name: 'Meiji Jingu Shrine', ja: '明治神宮', coord: { lat: 35.6764, lng: 139.6993 }, nearestStation: 'Harajuku', city: 'Tokyo', category: 'shrine' },
  { name: 'Shinjuku Gyoen', ja: '新宿御苑', coord: { lat: 35.6852, lng: 139.71 }, nearestStation: 'Shinjuku', city: 'Tokyo', category: 'park' },
  { name: 'Tsukiji Outer Market', ja: '築地場外市場', coord: { lat: 35.6655, lng: 139.7707 }, nearestStation: 'Ginza', city: 'Tokyo', category: 'market' },
  { name: 'Imperial Palace East Gardens', ja: '皇居東御苑', coord: { lat: 35.6852, lng: 139.7528 }, nearestStation: 'Tokyo', city: 'Tokyo', category: 'park' },
  { name: 'Dotonbori', ja: '道頓堀', coord: { lat: 34.6687, lng: 135.5013 }, nearestStation: 'Namba', city: 'Osaka', category: 'nightlife' },
  { name: 'Osaka Castle', ja: '大阪城', coord: { lat: 34.6873, lng: 135.5262 }, nearestStation: 'Osaka', city: 'Osaka', category: 'attraction' },
  { name: 'Fushimi Inari Taisha', ja: '伏見稲荷大社', coord: { lat: 34.9671, lng: 135.7727 }, nearestStation: 'Kyoto', city: 'Kyoto', category: 'shrine' },
  { name: 'Kinkaku-ji (Golden Pavilion)', ja: '金閣寺', coord: { lat: 35.0394, lng: 135.7292 }, nearestStation: 'Kyoto', city: 'Kyoto', category: 'temple' },
  { name: 'Kiyomizu-dera', ja: '清水寺', coord: { lat: 34.9949, lng: 135.785 }, nearestStation: 'Kyoto-kawaramachi (Hankyu)', city: 'Kyoto', category: 'temple' },
  { name: 'Arashiyama Bamboo Grove', ja: '嵐山竹林の小径', coord: { lat: 35.017, lng: 135.6713 }, nearestStation: 'Kyoto', city: 'Kyoto', category: 'attraction' },
  { name: 'Nara Park', ja: '奈良公園', coord: { lat: 34.685, lng: 135.843 }, nearestStation: 'Kyoto', city: 'Nara', category: 'park' },
];

export const CITIES: { name: string; ja: string; coord: LatLng }[] = [
  { name: 'Tokyo', ja: '東京', coord: { lat: 35.6812, lng: 139.7671 } },
  { name: 'Yokohama', ja: '横浜', coord: { lat: 35.4658, lng: 139.6223 } },
  { name: 'Narita', ja: '成田', coord: { lat: 35.7764, lng: 140.3183 } },
  { name: 'Osaka', ja: '大阪', coord: { lat: 34.7025, lng: 135.4959 } },
  { name: 'Kyoto', ja: '京都', coord: { lat: 34.9858, lng: 135.7588 } },
  { name: 'Nara', ja: '奈良', coord: { lat: 34.6851, lng: 135.8048 } },
  { name: 'Kobe', ja: '神戸', coord: { lat: 34.6901, lng: 135.1955 } },
  { name: 'Nagoya', ja: '名古屋', coord: { lat: 35.1709, lng: 136.8815 } },
  { name: 'Hiroshima', ja: '広島', coord: { lat: 34.3978, lng: 132.4753 } },
  { name: 'Fukuoka', ja: '福岡', coord: { lat: 33.5902, lng: 130.4017 } },
  { name: 'Sapporo', ja: '札幌', coord: { lat: 43.0687, lng: 141.3508 } },
  { name: 'Sendai', ja: '仙台', coord: { lat: 38.2601, lng: 140.8822 } },
  { name: 'Okinawa (Naha)', ja: '那覇', coord: { lat: 26.2124, lng: 127.6809 } },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9぀-ヿ一-龯]+/g, ' ').trim();

export type GazetteerHit =
  | { kind: 'station'; station: StationInfo; score: number }
  | { kind: 'landmark'; landmark: Landmark; score: number };

/** Fuzzy offline lookup of a destination by English, Japanese or alias. */
export function searchGazetteer(q: string): GazetteerHit[] {
  const n = norm(q);
  if (!n) return [];
  const hits: GazetteerHit[] = [];
  const score = (cands: string[]) => {
    let best = 0;
    for (const c of cands) {
      const cn = norm(c);
      if (!cn) continue;
      if (cn === n) best = Math.max(best, 100);
      else if (cn.startsWith(n) || n.startsWith(cn)) best = Math.max(best, 80);
      else if (cn.includes(n) || n.includes(cn)) best = Math.max(best, 60);
    }
    return best;
  };
  for (const s of STATIONS) {
    const sc = score([s.en, s.ja, s.en + ' station', ...(s.aliases ?? [])]);
    if (sc) hits.push({ kind: 'station', station: s, score: sc });
  }
  for (const l of LANDMARKS) {
    const sc = score([l.name, l.ja, ...(l.aliases ?? [])]);
    if (sc) hits.push({ kind: 'landmark', landmark: l, score: sc + 1 });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 8);
}

export function stationByName(en: string): StationInfo | undefined {
  return STATIONS.find((s) => s.en === en);
}

export function nearestStation(p: LatLng): StationInfo {
  let best = STATIONS[0];
  let bd = Infinity;
  for (const s of STATIONS) {
    if (!s.coord) continue;
    const d = Math.hypot(s.coord.lat - p.lat, (s.coord.lng - p.lng) * Math.cos((p.lat * Math.PI) / 180));
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}
