// Replace Japanese text inside API results with English, via a name translator
// (Claude) and an in-memory cache. Fields named in KEEP hold the original
// Japanese on purpose (so the traveller can match signs) and are left alone.
// If translation fails, the Japanese stays: nothing is guessed.
export type Translate = (names: string[]) => Promise<Record<string, string>>;

export const JP = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const C = '々-〇぀-ヿ㐀-鿿';
// A run starts with a Japanese character and may carry digits and joiners inside (国道246号, 1丁目, 泉岳寺-羽田空港).
const JP_RUN = new RegExp(`[${C}](?:[${C}0-9\\-/・ー]*[${C}0-9])?`, 'g');
const KEEP = new Set(['ja', 'nameJa', 'addressJa', 'exitJa', 'sourceNote', 'id', 'mapsUrl']);

export async function toEnglish<T>(data: T, translate: Translate, cache: Map<string, string>, wholeNames: string[] = []): Promise<T> {
  const found = new Set<string>();
  const walk = (v: unknown, key?: string, fn?: (s: string) => string): unknown => {
    if (typeof v === 'string') {
      if ((key && KEEP.has(key)) || !JP.test(v)) return v;
      const norm = v.normalize('NFKC');
      if (!fn) {
        for (const m of norm.match(JP_RUN) ?? []) found.add(m);
        return v;
      }
      return fn(norm);
    }
    if (Array.isArray(v)) return v.map((x) => walk(x, key, fn));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k, fn)]));
    return v;
  };
  walk(data);
  for (const n of wholeNames) if (JP.test(n)) found.add(n.normalize('NFKC'));
  const missing = [...found].filter((n) => !cache.has(n));
  if (missing.length) {
    try {
      const got = await translate(missing.slice(0, 150));
      for (const [ja, en] of Object.entries(got)) if (en && !JP.test(en)) cache.set(ja.normalize('NFKC'), en);
      if (cache.size > 5000) cache.clear();
    } catch {
      /* keep Japanese if translation fails */
    }
  }
  // Longest names first, so "JR山手線" wins over its "山手線" piece.
  const keys = [...found].filter((k) => cache.has(k)).sort((a, b) => b.length - a.length);
  const tr = (s: string) => {
    for (const k of keys) if (s.includes(k)) s = s.split(k).join(cache.get(k)!);
    return s;
  };
  return walk(data, undefined, tr) as T;
}
