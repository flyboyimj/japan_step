// JapanStep API server.
// - Keeps every third-party key server-side; the browser only calls /api/*.
// - Each integration is optional: /api/status tells the app what is live, and
//   the app falls back to clearly-labelled offline/reference data otherwise.
// - Stores nothing: no database, no request logging of user content.
import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { createClaude } from './claude.js';
import { navitimeTransit, englishNames, addPlatforms } from './navitime.js';
import { toEnglish, JP } from './english.js';

const env = (k: string) => (process.env[k] ?? '').trim() || undefined;
const GOOGLE_KEY = env('GOOGLE_MAPS_API_KEY');
const TRANSLATE_KEY = env('GOOGLE_TRANSLATE_API_KEY') ?? (env('GOOGLE_TRANSLATE_USE_MAPS_KEY') ? GOOGLE_KEY : undefined);
const DEEPL_KEY = env('DEEPL_API_KEY');
const RAPIDAPI_KEY = env('RAPIDAPI_KEY');
const NAVITIME_BASE = env('NAVITIME_BASE_URL'); // direct contract, e.g. https://{HOST}/{CID}/v1
const PORT = Number(env('PORT') ?? 8787);
const ORIGIN = env('ALLOWED_ORIGIN');

const nameCache = new Map<string, string>();
const platformCache = new Map<string, string | null>();
const claude = createClaude(env('ANTHROPIC_API_KEY'), env('ANTHROPIC_MODEL') ?? 'claude-opus-5-5');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

// Basic security headers + optional CORS for a separately-hosted frontend.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=(self)');
  if (ORIGIN && req.path.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', ORIGIN);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    if (req.method === 'OPTIONS') return void res.sendStatus(204);
  }
  next();
});

// Tiny in-memory rate limiter (per IP, per minute) to protect paid API quotas.
const hits = new Map<string, { n: number; t: number }>();
function limit(perMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || now - h.t > 60000) hits.set(key, { n: 1, t: now });
    else if (++h.n > perMin) return void res.status(429).json({ error: 'Too many requests — please wait a minute.' });
    next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (now - v.t > 120000) hits.delete(k);
}, 60000).unref();

const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response) =>
  fn(req, res).catch((e: Error) => {
    console.error(`[${req.path}]`, e.message);
    res.status(502).json({ error: e.message || 'Upstream error' });
  });

const isCoord = (c: unknown): c is { lat: number; lng: number } =>
  !!c && typeof (c as { lat: unknown }).lat === 'number' && typeof (c as { lng: unknown }).lng === 'number' && Math.abs((c as { lat: number }).lat) <= 90;

async function jfetch<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}: ${text.slice(0, 200)}`);
  return JSON.parse(text) as T;
}

// ---------------------------------------------------------------- status
app.get('/api/status', (_req, res) => {
  res.json({
    transit: !!(RAPIDAPI_KEY || NAVITIME_BASE),
    places: !!GOOGLE_KEY,
    geocode: !!GOOGLE_KEY,
    routes: !!GOOGLE_KEY,
    translate: !!(TRANSLATE_KEY || DEEPL_KEY || claude),
    ai: !!claude,
    vision: !!claude,
    fx: true,
    version: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? null,
  });
});

// ---------------------------------------------------------------- geocode
app.post(
  '/api/geocode',
  limit(30),
  wrap(async (req, res) => {
    if (!GOOGLE_KEY) return void res.status(501).json({ error: 'Geocoding not configured' });
    const q = String(req.body?.q ?? '').slice(0, 300);
    if (!q) return void res.status(400).json({ error: 'Missing query' });
    const u = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    u.searchParams.set('address', q);
    u.searchParams.set('region', 'jp');
    u.searchParams.set('language', 'en');
    u.searchParams.set('key', GOOGLE_KEY);
    const j = await jfetch<{ status: string; results: { formatted_address: string; geometry: { location: { lat: number; lng: number } }; address_components: { long_name: string; types: string[] }[] }[] }>(u.toString());
    if (j.status !== 'OK' && j.status !== 'ZERO_RESULTS') throw new Error(`Geocoding: ${j.status}`);
    res.json({
      results: j.results.slice(0, 5).map((r, i) => ({
        // Geocoding often labels a named place (e.g. a shrine) by its street address; for the top hit
        // of a name search (no digits typed) show the name the traveller typed, with the address below.
        name:
          r.address_components.find((c) => c.types.includes('point_of_interest') || c.types.includes('establishment'))?.long_name ??
          (i === 0 && !/\d/.test(q) ? q : r.formatted_address.split(',')[0]),
        address: r.formatted_address,
        coord: r.geometry.location,
      })),
    });
  }),
);

// ---------------------------------------------------------------- places
const TYPE_MAP: Record<string, string | undefined> = {
  restaurant: 'restaurant', ramen: 'ramen_restaurant', sushi: 'sushi_restaurant', cafe: 'cafe', konbini: 'convenience_store',
  pharmacy: 'pharmacy', mall: 'shopping_mall', clothing: 'clothing_store', attraction: 'tourist_attraction', bar: 'bar',
  nightlife: 'night_club', restroom: 'public_bathroom', atm: 'atm', hospital: 'hospital', police: 'police', station: 'train_station',
};
const PLACE_FIELDS = [
  'places.id', 'places.displayName', 'places.formattedAddress', 'places.location', 'places.rating', 'places.userRatingCount',
  'places.priceLevel', 'places.currentOpeningHours.openNow', 'places.regularOpeningHours.weekdayDescriptions', 'places.googleMapsUri',
  'places.paymentOptions', 'places.primaryTypeDisplayName',
].join(',');

type GPlace = {
  id: string; displayName?: { text: string }; formattedAddress?: string; location: { latitude: number; longitude: number }; rating?: number; userRatingCount?: number;
  priceLevel?: string; currentOpeningHours?: { openNow?: boolean }; regularOpeningHours?: { weekdayDescriptions?: string[] }; googleMapsUri?: string;
  paymentOptions?: { acceptsCreditCards?: boolean; acceptsCashOnly?: boolean; acceptsNfc?: boolean }; primaryTypeDisplayName?: { text: string };
};

app.post(
  '/api/places',
  limit(20),
  wrap(async (req, res) => {
    if (!GOOGLE_KEY) return void res.status(501).json({ error: 'Places not configured' });
    const { category, near, query } = req.body ?? {};
    if (!isCoord(near)) return void res.status(400).json({ error: 'Missing location' });
    const headers = { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY, 'X-Goog-FieldMask': PLACE_FIELDS };
    const type = TYPE_MAP[String(category)];
    // Sights are worth a longer trip, so search wider and let Google rank by popularity.
    const sights = category === 'attraction';
    const popular = sights || req.body?.rank === 'popular';
    const circle = { center: { latitude: near.lat, longitude: near.lng }, radius: sights ? 5000 : 1500 };
    let places: GPlace[] = [];
    if (type && !query) {
      try {
        const j = await jfetch<{ places?: GPlace[] }>('https://places.googleapis.com/v1/places:searchNearby', {
          method: 'POST', headers,
          body: JSON.stringify({ includedTypes: [type], maxResultCount: 20, rankPreference: popular ? 'POPULARITY' : 'DISTANCE', languageCode: 'en', regionCode: 'JP', locationRestriction: { circle } }),
        });
        places = j.places ?? [];
      } catch (e) {
        console.warn('nearby failed, falling back to text search:', (e as Error).message);
      }
    }
    if (!places.length) {
      const j = await jfetch<{ places?: GPlace[] }>('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST', headers,
        body: JSON.stringify({ textQuery: String(query || category).slice(0, 100), pageSize: 15, languageCode: 'en', regionCode: 'JP', locationBias: { circle } }),
      });
      places = j.places ?? [];
    }
    let out = places.map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? 'Unnamed place',
        nameJa: p.displayName?.text && JP.test(p.displayName.text) ? p.displayName.text : undefined,
        addressJa: p.formattedAddress && JP.test(p.formattedAddress) ? p.formattedAddress : undefined,
        category: p.primaryTypeDisplayName?.text ?? String(category),
        coord: { lat: p.location.latitude, lng: p.location.longitude },
        address: p.formattedAddress,
        rating: p.rating,
        ratingCount: p.userRatingCount,
        priceLevel: p.priceLevel ? ({ PRICE_LEVEL_FREE: 'Free', PRICE_LEVEL_INEXPENSIVE: '¥', PRICE_LEVEL_MODERATE: '¥¥', PRICE_LEVEL_EXPENSIVE: '¥¥¥', PRICE_LEVEL_VERY_EXPENSIVE: '¥¥¥¥' } as Record<string, string>)[p.priceLevel] : undefined,
        openNow: p.currentOpeningHours?.openNow ?? null,
        hours: p.regularOpeningHours?.weekdayDescriptions,
        englishFriendly: null, // not available from Google Places
        payment: p.paymentOptions
          ? [p.paymentOptions.acceptsCashOnly ? 'Cash only' : 'Cash', p.paymentOptions.acceptsCreditCards ? 'Credit card' : '', p.paymentOptions.acceptsNfc ? 'Contactless/IC' : ''].filter(Boolean)
          : undefined,
        mapsUrl: p.googleMapsUri,
        provenance: 'live' as const,
      }));
    if (claude) out = await toEnglish(out, (n) => claude.englishNames(n), nameCache);
    res.json({ places: out });
  }),
);

// ---------------------------------------------------------------- walk / drive (Google Routes)
app.post(
  '/api/route',
  limit(30),
  wrap(async (req, res) => {
    if (!GOOGLE_KEY) return void res.status(501).json({ error: 'Routes not configured' });
    const { from, to, mode } = req.body ?? {};
    if (!isCoord(from) || !isCoord(to)) return void res.status(400).json({ error: 'Missing coordinates' });
    const j = await jfetch<{ routes?: { duration: string; distanceMeters: number; polyline?: { encodedPolyline?: string }; legs: { steps: { distanceMeters: number; navigationInstruction?: { instructions: string } }[] }[] }[] }>(
      'https://routes.googleapis.com/directions/v2:computeRoutes',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY, 'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps.distanceMeters,routes.legs.steps.navigationInstruction' },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
          destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
          travelMode: mode === 'DRIVE' ? 'DRIVE' : 'WALK',
          languageCode: 'en',
          regionCode: 'JP',
        }),
      },
    );
    const r = j.routes?.[0];
    if (!r) return void res.status(404).json({ error: 'No route found' });
    let steps = r.legs.flatMap((l) => l.steps).filter((s) => s.navigationInstruction).map((s) => ({ text: s.navigationInstruction!.instructions, distanceM: s.distanceMeters }));
    if (claude) steps = await toEnglish(steps, (n) => claude.englishNames(n), nameCache);
    res.json({ durationMin: Math.round(parseInt(r.duration) / 60), distanceM: r.distanceMeters, steps, path: r.polyline?.encodedPolyline ? decodePolyline(r.polyline.encodedPolyline) : undefined });
  }),
);

/** Google encoded polyline → coordinates (thinned to at most ~300 points). */
function decodePolyline(enc: string): { lat: number; lng: number }[] {
  const pts: { lat: number; lng: number }[] = [];
  let i = 0, lat = 0, lng = 0;
  while (i < enc.length) {
    for (const which of [0, 1]) {
      let b, shift = 0, result = 0;
      do {
        b = enc.charCodeAt(i++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += d;
      else lng += d;
    }
    pts.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  const step = Math.ceil(pts.length / 300);
  return step > 1 ? pts.filter((_, k) => k % step === 0 || k === pts.length - 1) : pts;
}

// ---------------------------------------------------------------- transit (NAVITIME)
app.post(
  '/api/transit',
  limit(15),
  wrap(async (req, res) => {
    if (!RAPIDAPI_KEY && !NAVITIME_BASE) return void res.status(501).json({ error: 'Transit routing not configured' });
    const { from, to, fromName, toName, order } = req.body ?? {};
    if (!isCoord(from) || !isCoord(to)) return void res.status(400).json({ error: 'Missing coordinates' });
    let options = await navitimeTransit({ from, to, fromName: String(fromName ?? 'Start'), toName: String(toName ?? 'Destination'), order, rapidApiKey: RAPIDAPI_KEY, baseUrl: NAVITIME_BASE });
    if (claude) {
      // Platforms already known are filled now; the rest are looked up by /api/platforms in the background.
      options = await addPlatforms(options, null, platformCache);
      if (!NAVITIME_BASE) options = await englishNames(options, (n) => claude.englishNames(n), nameCache);
    }
    res.json({ options });
  }),
);

// ---------------------------------------------------------------- translate
app.post(
  '/api/translate',
  limit(40),
  wrap(async (req, res) => {
    const text = String(req.body?.text ?? '').slice(0, 2000);
    const target = req.body?.target === 'en' ? 'en' : 'ja';
    if (!text) return void res.status(400).json({ error: 'Missing text' });
    if (DEEPL_KEY) {
      const host = DEEPL_KEY.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
      const j = await jfetch<{ translations: { text: string }[] }>(`https://${host}/v2/translate`, {
        method: 'POST',
        headers: { Authorization: `DeepL-Auth-Key ${DEEPL_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: [text], target_lang: target === 'ja' ? 'JA' : 'EN-US' }),
      });
      return void res.json({ text: j.translations[0].text, provider: 'DeepL' });
    }
    if (TRANSLATE_KEY) {
      const j = await jfetch<{ data: { translations: { translatedText: string }[] } }>(`https://translation.googleapis.com/language/translate/v2?key=${TRANSLATE_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: text, target, format: 'text' }),
      });
      return void res.json({ text: j.data.translations[0].translatedText, provider: 'Google Cloud Translation' });
    }
    if (claude) return void res.json({ ...(await claude.translate(text, target)), provider: 'Claude' });
    res.status(501).json({ error: 'Translation not configured' });
  }),
);

// ---------------------------------------------------------------- AI concierge & vision
app.post(
  '/api/chat',
  limit(12),
  wrap(async (req, res) => {
    if (!claude) return void res.status(501).json({ error: 'AI not configured' });
    const msgs = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const clean = msgs
      .filter((m: { role?: string; content?: unknown }) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-12)
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    if (!clean.length || clean[clean.length - 1].role !== 'user') return void res.status(400).json({ error: 'Last message must be from the user' });
    const reply = await claude.chat(clean, req.body?.context ?? {});
    res.json({ reply });
  }),
);

app.post(
  '/api/vision',
  limit(8),
  wrap(async (req, res) => {
    if (!claude) return void res.status(501).json({ error: 'AI not configured' });
    const { image, mediaType, mode } = req.body ?? {};
    if (typeof image !== 'string' || image.length > 7_000_000) return void res.status(400).json({ error: 'Image missing or too large' });
    const mt = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mediaType) ? mediaType : 'image/jpeg';
    res.json(await claude.vision(image, mt, mode === 'menu' ? 'menu' : mode === 'general' ? 'general' : 'sign'));
  }),
);

// ---------------------------------------------------------------- exchange rate
let fxCache: { rate: number; date: string; source: string; at: number } | null = null;
// ---------------------------------------------------------------- platforms
// Usual departure platform per (station, line, direction), looked up on the web by Claude.
// Called by the app after it shows routes. Cached; marked as an estimate in the app.
app.post(
  '/api/platforms',
  limit(10),
  wrap(async (req, res) => {
    if (!claude) return void res.status(501).json({ error: 'AI not configured' });
    const qs = (Array.isArray(req.body?.queries) ? req.body.queries : [])
      .slice(0, 8)
      .map((x: Record<string, unknown>) => ({ station: String(x.station ?? '').slice(0, 60), line: String(x.line ?? '').slice(0, 80), towards: String(x.towards ?? '').slice(0, 60) }))
      .filter((x: { station: string; line: string }) => x.station && x.line);
    const keyOf = (x: { station: string; line: string; towards: string }) => `q|${x.station}|${x.line}|${x.towards}`;
    const todo = qs.filter((x: { station: string; line: string; towards: string }) => !platformCache.has(keyOf(x)));
    if (todo.length) {
      try {
        const got = await claude.platforms(todo.map((x: { station: string; line: string; towards: string }, i: number) => ({ key: String(i), ...x })));
        todo.forEach((x: { station: string; line: string; towards: string }, i: number) => platformCache.set(keyOf(x), got[String(i)] ?? null));
      } catch (e) {
        console.warn('platform lookup failed', (e as Error).message);
      }
    }
    res.json({ platforms: qs.map((x: { station: string; line: string; towards: string }) => platformCache.get(keyOf(x)) ?? null) });
  }),
);

// ---------------------------------------------------------------- text to speech
// Google Cloud Text-to-Speech with the same Google key (the API must be enabled on
// that Google Cloud project). Phones without a Japanese voice installed stay silent
// with the browser's built-in speech, so the app plays this audio first.
const ttsCache = new Map<string, Buffer>();
app.post(
  '/api/tts',
  limit(40),
  wrap(async (req, res) => {
    if (!GOOGLE_KEY) return void res.status(501).json({ error: 'Speech not configured' });
    const text = String(req.body?.text ?? '').slice(0, 1500).trim();
    const lang = req.body?.lang === 'ja-JP' ? 'ja-JP' : 'en-US';
    if (!text) return void res.status(400).json({ error: 'Missing text' });
    const key = `${lang}|${text}`;
    let audio = ttsCache.get(key);
    if (!audio) {
      const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: lang, name: lang === 'ja-JP' ? 'ja-JP-Wavenet-B' : 'en-US-Wavenet-F' },
          audioConfig: { audioEncoding: 'MP3', speakingRate: lang === 'ja-JP' ? 0.9 : 1 },
        }),
        signal: AbortSignal.timeout(15000),
      });
      const j = (await r.json()) as { audioContent?: string; error?: { message?: string; status?: string; details?: { reason?: string; metadata?: Record<string, string> }[] } };
      if (!r.ok || !j.audioContent) {
        const reason = j.error?.details?.find((d) => d.reason)?.reason; // e.g. SERVICE_DISABLED, API_KEY_SERVICE_BLOCKED
        console.warn('tts failed', JSON.stringify(j.error?.details ?? []));
        return void res.status(502).json({ error: `Text-to-speech: ${j.error?.status ?? r.status} ${j.error?.message ?? ''}`.trim(), reason });
      }
      audio = Buffer.from(j.audioContent, 'base64');
      if (ttsCache.size > 500) ttsCache.clear();
      ttsCache.set(key, audio);
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(audio);
  }),
);

app.get(
  '/api/fx',
  wrap(async (_req, res) => {
    if (!fxCache || Date.now() - fxCache.at > 6 * 3600_000) {
      const j = await jfetch<{ rates: { JPY: number }; date: string }>('https://api.frankfurter.dev/v1/latest?base=USD&symbols=JPY');
      fxCache = { rate: j.rates.JPY, date: j.date, source: 'European Central Bank reference rate (via Frankfurter)', at: Date.now() };
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(fxCache);
  }),
);

app.use('/api', (_req, res) => void res.status(404).json({ error: 'Not found' }));

// ---------------------------------------------------------------- static app
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '..', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h', setHeaders: (res, p) => p.endsWith('sw.js') && res.setHeader('Cache-Control', 'no-cache') }));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

if (process.env.VITEST !== 'true') {
  app.listen(PORT, () => {
    console.log(`JapanStep server on http://localhost:${PORT}`);
    console.log(
      'Integrations:',
      JSON.stringify({ transit: !!(RAPIDAPI_KEY || NAVITIME_BASE), google: !!GOOGLE_KEY, translate: !!(TRANSLATE_KEY || DEEPL_KEY), ai: !!claude }),
    );
  });
}

export default app;
