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
  // --- Wider coverage (approximate coordinates) ---
  ...([
    // JR Yamanote Line loop
    ['Kanda', '神田', 'JY02', 35.6918, 139.7709, ['JY']], ['Okachimachi', '御徒町', 'JY04', 35.7075, 139.7748, ['JY'], ['ameyoko']],
    ['Uguisudani', '鶯谷', 'JY06', 35.7215, 139.7781, ['JY']], ['Nippori', '日暮里', 'JY07', 35.7278, 139.771, ['JY', 'KS'], ['yanaka']],
    ['Nishi-Nippori', '西日暮里', 'JY08', 35.732, 139.7668, ['JY']], ['Tabata', '田端', 'JY09', 35.7381, 139.7608, ['JY']],
    ['Komagome', '駒込', 'JY10', 35.7365, 139.747, ['JY']], ['Sugamo', '巣鴨', 'JY11', 35.7334, 139.7393, ['JY']],
    ['Otsuka', '大塚', 'JY12', 35.7318, 139.729, ['JY']], ['Mejiro', '目白', 'JY14', 35.7212, 139.7065, ['JY']],
    ['Takadanobaba', '高田馬場', 'JY15', 35.7128, 139.7038, ['JY']], ['Shin-Okubo', '新大久保', 'JY16', 35.7013, 139.7, ['JY'], ['koreatown']],
    ['Yoyogi', '代々木', 'JY18', 35.6831, 139.702, ['JY', 'JB']], ['Ebisu', '恵比寿', 'JY21', 35.6467, 139.7101, ['JY']],
    ['Meguro', '目黒', 'JY22', 35.6339, 139.7158, ['JY']], ['Gotanda', '五反田', 'JY23', 35.6262, 139.7236, ['JY']],
    ['Osaki', '大崎', 'JY24', 35.6197, 139.7286, ['JY']], ['Takanawa Gateway', '高輪ゲートウェイ', 'JY26', 35.6355, 139.7407, ['JY']],
    ['Tamachi', '田町', 'JY27', 35.6457, 139.7476, ['JY']], ['Shimbashi', '新橋', 'JY29', 35.6663, 139.7583, ['JY', 'G', 'A'], ['shinbashi']],
    ['Yurakucho', '有楽町', 'JY30', 35.6751, 139.7633, ['JY']],
    // Keikyu Airport Line (Haneda area, Ota City)
    ['Keikyu Kamata', '京急蒲田', 'KK11', 35.5608, 139.7238, ['KK']], ['Kojiya', '糀谷', 'KK12', 35.5546, 139.7297, ['KK']],
    ['Otorii', '大鳥居', 'KK13', 35.5518, 139.7366, ['KK']], ['Anamori-inari', '穴守稲荷', 'KK14', 35.5503, 139.7464, ['KK'], ['anamori inari', 'anamori']],
    ['Tenkubashi', '天空橋', 'KK15', 35.5487, 139.754, ['KK', 'MO'], ['haneda innovation city']],
    ['Kamata', '蒲田', 'JK17', 35.5627, 139.716, ['JK']],
    // Tokyo — popular areas
    ['Roppongi', '六本木', 'H04', 35.6628, 139.7314, ['H'], ['roppongi hills']], ['Omotesando', '表参道', 'G02', 35.6652, 139.7123, ['G']],
    ['Tsukiji', '築地', 'H11', 35.6681, 139.772, ['H']], ['Naka-Meguro', '中目黒', 'H01', 35.644, 139.699, ['H'], ['nakameguro']],
    ['Ryogoku', '両国', 'JB21', 35.6966, 139.7934, ['JB'], ['sumo', 'kokugikan']], ['Kinshicho', '錦糸町', 'JB22', 35.6966, 139.814, ['JB']],
    ['Kichijoji', '吉祥寺', 'JC11', 35.7033, 139.5797, ['JC'], ['inokashira']], ['Shimokitazawa', '下北沢', 'OH07', 35.6616, 139.668, [], ['shimokita']],
    ['Tokyo Skytree', 'とうきょうスカイツリー', 'TS02', 35.71, 139.8094, []], ['Maihama', '舞浜', 'JE07', 35.6365, 139.8838, [], ['disney', 'disneyland', 'disneysea']],
    ['Odaiba-kaihinkoen', 'お台場海浜公園', 'U06', 35.6299, 139.7787, [], ['odaiba']], ['Toyosu', '豊洲', 'U16', 35.6549, 139.7966, [], ['teamlab']],
    ['Yokohama', '横浜', undefined, 35.4658, 139.6223, ['KK'], ['minato mirai']],
    // Kyoto
    ['Gion-shijo', '祇園四条', 'KH39', 35.0036, 135.7724, [], ['gion']], ['Kiyomizu-gojo', '清水五条', 'KH40', 34.9958, 135.769, []],
    ['Fushimi-inari', '伏見稲荷', 'KH34', 34.9675, 135.7726, []], ['Inari', '稲荷', undefined, 34.967, 135.7705, []],
    ['Saga-Arashiyama', '嵯峨嵐山', undefined, 35.0181, 135.6813, [], ['arashiyama']], ['Kintetsu-Nara', '近鉄奈良', undefined, 34.6843, 135.8279, []],
    ['Nara', '奈良', undefined, 34.6811, 135.8196, []],
    // Osaka & Kansai
    ['Shinsaibashi', '心斎橋', 'M19', 34.675, 135.5011, ['OM']], ['Tennoji', '天王寺', 'M23', 34.6466, 135.5133, ['OM'], ['abeno harukas']],
    ['Universal City', 'ユニバーサルシティ', 'JR-P15', 34.668, 135.4363, [], ['usj', 'universal studios']], ['Osakajokoen', '大阪城公園', 'JR-O08', 34.688, 135.5341, [], ['osaka castle park']],
    ['Nipponbashi', '日本橋', undefined, 34.6658, 135.5064, [], ['den den town', 'kuromon']], ['Sannomiya', '三宮', undefined, 34.6946, 135.1955, [], ['kobe']],
    // Other cities
    ['Hiroshima', '広島', undefined, 34.3977, 132.4753, []], ['Hakata', '博多', undefined, 33.5897, 130.4207, [], ['fukuoka']],
    ['Sapporo', '札幌', undefined, 43.0687, 141.3508, []], ['Sendai', '仙台', undefined, 38.2601, 140.8822, []],
    ['Kanazawa', '金沢', undefined, 36.5781, 136.6476, []], ['Hakone-Yumoto', '箱根湯本', undefined, 35.2326, 139.105, [], ['hakone']],
    ['Nikko', '日光', undefined, 36.748, 139.6194, []],
  ] as [string, string, string | undefined, number, number, string[], string[]?][]).map(([en, ja, code, lat, lng, lines, aliases]) => ({
    en, ja, code, lines, city: '', coord: { lat, lng }, aliases,
  })),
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
  { name: 'Tokyo Skytree', ja: '東京スカイツリー', coord: { lat: 35.7101, lng: 139.8107 }, nearestStation: 'Tokyo Skytree', city: 'Tokyo', category: 'attraction' },
  { name: 'Meiji Jingu Shrine', ja: '明治神宮', coord: { lat: 35.6764, lng: 139.6993 }, nearestStation: 'Harajuku', city: 'Tokyo', category: 'shrine' },
  { name: 'Shinjuku Gyoen', ja: '新宿御苑', coord: { lat: 35.6852, lng: 139.71 }, nearestStation: 'Shinjuku', city: 'Tokyo', category: 'park' },
  { name: 'Tsukiji Outer Market', ja: '築地場外市場', coord: { lat: 35.6655, lng: 139.7707 }, nearestStation: 'Tsukiji', city: 'Tokyo', category: 'market' },
  { name: 'Imperial Palace East Gardens', ja: '皇居東御苑', coord: { lat: 35.6852, lng: 139.7528 }, nearestStation: 'Tokyo', city: 'Tokyo', category: 'park' },
  { name: 'Dotonbori', ja: '道頓堀', coord: { lat: 34.6687, lng: 135.5013 }, nearestStation: 'Namba', city: 'Osaka', category: 'nightlife' },
  { name: 'Osaka Castle', ja: '大阪城', coord: { lat: 34.6873, lng: 135.5262 }, nearestStation: 'Osakajokoen', city: 'Osaka', category: 'attraction' },
  { name: 'Fushimi Inari Taisha', ja: '伏見稲荷大社', coord: { lat: 34.9671, lng: 135.7727 }, nearestStation: 'Inari', city: 'Kyoto', category: 'shrine' },
  { name: 'Kinkaku-ji (Golden Pavilion)', ja: '金閣寺', coord: { lat: 35.0394, lng: 135.7292 }, nearestStation: 'Kyoto', city: 'Kyoto', category: 'temple' },
  { name: 'Kiyomizu-dera', ja: '清水寺', coord: { lat: 34.9949, lng: 135.785 }, nearestStation: 'Kiyomizu-gojo', city: 'Kyoto', category: 'temple' },
  { name: 'Arashiyama Bamboo Grove', ja: '嵐山竹林の小径', coord: { lat: 35.017, lng: 135.6713 }, nearestStation: 'Saga-Arashiyama', city: 'Kyoto', category: 'attraction' },
  { name: 'Nara Park', ja: '奈良公園', coord: { lat: 34.685, lng: 135.843 }, nearestStation: 'Kintetsu-Nara', city: 'Nara', category: 'park' },
  { name: 'Anamori Inari Shrine', ja: '穴守稲荷神社', coord: { lat: 35.5493, lng: 139.745 }, nearestStation: 'Anamori-inari', city: 'Tokyo', category: 'shrine', aliases: ['anamori inari jinja'] },
  { name: 'Takeshita Street', ja: '竹下通り', coord: { lat: 35.6716, lng: 139.7036 }, nearestStation: 'Harajuku', city: 'Tokyo', category: 'market' },
  { name: 'Ueno Park', ja: '上野公園', coord: { lat: 35.7156, lng: 139.7745 }, nearestStation: 'Ueno', city: 'Tokyo', category: 'park' },
  { name: 'Ameyoko Market', ja: 'アメ横', coord: { lat: 35.7101, lng: 139.7745 }, nearestStation: 'Okachimachi', city: 'Tokyo', category: 'market', aliases: ['ameya yokocho'] },
  { name: 'Shinjuku Golden Gai', ja: '新宿ゴールデン街', coord: { lat: 35.6939, lng: 139.7046 }, nearestStation: 'Shinjuku', city: 'Tokyo', category: 'nightlife' },
  { name: 'Omoide Yokocho', ja: '思い出横丁', coord: { lat: 35.6929, lng: 139.6995 }, nearestStation: 'Shinjuku', city: 'Tokyo', category: 'nightlife' },
  { name: 'Roppongi Hills', ja: '六本木ヒルズ', coord: { lat: 35.6604, lng: 139.7292 }, nearestStation: 'Roppongi', city: 'Tokyo', category: 'attraction' },
  { name: 'teamLab Planets', ja: 'チームラボプラネッツ', coord: { lat: 35.6491, lng: 139.7898 }, nearestStation: 'Toyosu', city: 'Tokyo', category: 'attraction' },
  { name: 'Tokyo Disneyland', ja: '東京ディズニーランド', coord: { lat: 35.6329, lng: 139.8804 }, nearestStation: 'Maihama', city: 'Tokyo', category: 'attraction' },
  { name: 'Ryogoku Kokugikan (Sumo)', ja: '両国国技館', coord: { lat: 35.6969, lng: 139.7934 }, nearestStation: 'Ryogoku', city: 'Tokyo', category: 'attraction' },
  { name: 'Nishiki Market', ja: '錦市場', coord: { lat: 35.005, lng: 135.7649 }, nearestStation: 'Kyoto-kawaramachi (Hankyu)', city: 'Kyoto', category: 'market' },
  { name: 'Gion', ja: '祇園', coord: { lat: 35.0037, lng: 135.775 }, nearestStation: 'Gion-shijo', city: 'Kyoto', category: 'attraction' },
  { name: 'Ginkaku-ji (Silver Pavilion)', ja: '銀閣寺', coord: { lat: 35.027, lng: 135.7982 }, nearestStation: 'Kyoto', city: 'Kyoto', category: 'temple' },
  { name: 'Universal Studios Japan', ja: 'ユニバーサル・スタジオ・ジャパン', coord: { lat: 34.6654, lng: 135.4323 }, nearestStation: 'Universal City', city: 'Osaka', category: 'attraction' },
  { name: 'Shinsekai / Tsutenkaku', ja: '新世界・通天閣', coord: { lat: 34.6525, lng: 135.5063 }, nearestStation: 'Tennoji', city: 'Osaka', category: 'attraction' },
  { name: 'Kuromon Market', ja: '黒門市場', coord: { lat: 34.6653, lng: 135.5065 }, nearestStation: 'Nipponbashi', city: 'Osaka', category: 'market' },
  { name: 'Umeda Sky Building', ja: '梅田スカイビル', coord: { lat: 34.7053, lng: 135.4906 }, nearestStation: 'Osaka', city: 'Osaka', category: 'attraction' },
  { name: 'Todai-ji', ja: '東大寺', coord: { lat: 34.689, lng: 135.8398 }, nearestStation: 'Kintetsu-Nara', city: 'Nara', category: 'temple' },
  { name: 'Hiroshima Peace Memorial Park', ja: '平和記念公園', coord: { lat: 34.3955, lng: 132.4536 }, nearestStation: 'Hiroshima', city: 'Hiroshima', category: 'attraction' },
  { name: 'Itsukushima Shrine (Miyajima)', ja: '厳島神社', coord: { lat: 34.2959, lng: 132.3197 }, nearestStation: 'Hiroshima', city: 'Hiroshima', category: 'shrine' },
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

/** Loose normaliser: lower-case, strip accents/macrons, drop spaces, hyphens and generic words. */
const GENERIC = /\b(station|sta|eki|jinja|shrine|temple|tera|dera|the|of|park|koen|market|ichiba)\b/g;
const norm = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ou|oo/g, 'o')
    .replace(/uu/g, 'u')
    .replace(/[駅]$/u, '')
    .replace(GENERIC, ' ')
    .replace(/[^a-z0-9぀-ヿ一-龯]+/g, '');

function bigrams(s: string) {
  const out = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) out.set(s.slice(i, i + 2), (out.get(s.slice(i, i + 2)) ?? 0) + 1);
  return out;
}
/** Dice similarity (0–1) — tolerant of typos and missing letters. */
export function similarity(a: string, b: string) {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const A = bigrams(a), B = bigrams(b);
  let hit = 0;
  for (const [k, n] of A) hit += Math.min(n, B.get(k) ?? 0);
  return (2 * hit) / (a.length - 1 + b.length - 1);
}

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
      else if (cn.startsWith(n) || n.startsWith(cn)) best = Math.max(best, Math.min(n.length, cn.length) >= 3 ? 80 : 0);
      else if ((cn.includes(n) && n.length >= 3) || (n.includes(cn) && cn.length >= 4)) best = Math.max(best, 60);
      else {
        const sim = similarity(n, cn);
        if (sim >= 0.7) best = Math.max(best, Math.round(30 + sim * 30));
      }
    }
    return best;
  };
  for (const s of STATIONS) {
    const sc = score([s.en, s.ja, ...(s.aliases ?? [])]);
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
