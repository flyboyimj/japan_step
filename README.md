# JapanStep 🔴

**Explore Japan. One step at a time.**

JapanStep is an installable, mobile-first web app (PWA) that guides English-speaking visitors through Japan step by step: trains, stations, translation, hotels, nearby places, airports and emergencies. It runs on iPhone, Android, tablets and desktop, and keeps working offline for saved information.

> **Honesty rule built into the app:** JapanStep never presents simulated or reference data as live directions. Every route, place and translation carries a badge, **LIVE**, **REFERENCE — NOT LIVE**, **DEMO DATA**, **ESTIMATE** or **SAVED**, and any platform, time or fare that isn't verified is shown as "Not verified".

---

## Contents
1. [Quick start](#1-quick-start)
2. [Project structure](#2-project-structure)
3. [API configuration](#3-api-configuration)
4. [Estimated monthly costs](#4-estimated-monthly-costs)
5. [Deployment](#5-deployment)
6. [Install on iPhone and Android](#6-install-on-iphone-and-android)
7. [Features: completed and limitations](#7-features-completed-and-limitations)
8. [Testing](#8-testing)

---

## Go live in about 15 minutes (everything working)

You need four free accounts. Each key you add switches on more of the app.

| # | Create this | Where | Paste as | Turns on |
|---|---|---|---|---|
| 1 | **Render** account (sign in with GitHub) | render.com | — (it hosts the app at an `https://…onrender.com` address) | Real web address: location, camera, microphone, install to phone |
| 2 | **Anthropic API key** (add about $10 credit) | console.anthropic.com → API Keys | `ANTHROPIC_API_KEY` | AI concierge, camera sign/menu translation, free-text translation |
| 3 | **Google Maps Platform key** (billing on; enable *Places API (New)*, *Geocoding API*, *Routes API*) | console.cloud.google.com → APIs & Services → Credentials | `GOOGLE_MAPS_API_KEY` | Any address search, real nearby places, walking routes |
| 4 | **RapidAPI key** + subscribe to *NAVITIME Route(totalnavi)* Basic (free, 500 searches/month) | rapidapi.com | `RAPIDAPI_KEY` | Live train, subway and Shinkansen directions |

Then on Render: **New → Blueprint → pick the `japan_step` repository → Apply**. Open the new service, go to **Environment**, paste the keys, and save (it redeploys by itself). Open the `onrender.com` address on your phone and install it (section 6).

## 1. Quick start

Requirements: **Node.js 20+**.

```bash
npm install
cp .env.example .env        # optional: add API keys (see section 3)
npm run dev                 # web app on http://localhost:5173, API on :8787
```

Production build and server (one process serves the app and the API):

```bash
npm run build
npm start                   # http://localhost:8787
```

With no keys at all, the app runs fully in **demo/reference mode**. The navigation flow, translation phrasebook, hotels, trip planner, expenses, airport guides, etiquette and emergency features all work. Live trains, real nearby places, free-text translation and the AI concierge switch on as you add keys.

Static demo build (no server, for previews): `npm run build:static`, then host the `dist/` folder anywhere.

---

## 2. Project structure

```
japanstep/
├── index.html                 # app shell + PWA meta tags
├── vite.config.ts             # Vite + PWA (service worker, manifest, offline caching)
├── tailwind.config.js         # red / white / black / neutral design tokens
├── public/                    # icons (192, 512, apple-touch)
├── src/
│   ├── App.tsx                # routes (HashRouter, so it works on any static host)
│   ├── components/            # Layout, SearchBox, MapView (Leaflet/OSM), UI kit, shortcuts
│   ├── pages/                 # Home, Navigate, Journey, Assist, Translate, Nearby, Airport,
│   │                          # Hotels, Money, Concierge, Trip, Etiquette, Emergency,
│   │                          # Trains, Offline, Settings
│   ├── lib/
│   │   ├── api.ts             # browser → /api client (no secrets in the browser)
│   │   ├── routing.ts         # destination resolution + journey assembly
│   │   ├── geo.ts             # geolocation (on demand), distances, Google Maps link parsing
│   │   ├── speech.ts          # text-to-speech, voice input, vibration
│   │   ├── storage.ts         # IndexedDB (idb-keyval) with localStorage fallback
│   │   ├── settings.tsx       # theme, text size, shortcuts, voice/vibration
│   │   └── types.ts           # shared types (Journey, Step, Place, Accommodation…)
│   └── data/                  # offline data: stations & lines, reference journeys,
│                              # phrasebook, airports, money/etiquette/emergency guides
├── server/
│   ├── index.ts               # Express API: status, geocode, places, routes, transit,
│   │                          # translate, chat, vision, fx; serves dist/ in production
│   ├── navitime.ts            # NAVITIME transit → step-by-step parser
│   └── claude.ts              # Claude concierge (+ web search), vision, translation
├── tests/core.test.ts         # unit tests (routing, parsers, scenarios)
├── .env.example               # every supported key, documented
├── Dockerfile, render.yaml    # deployment
```

---

## 3. API configuration

All keys live **only on the server** in `.env` (or your host's secret settings). The browser calls `/api/*`, never a third-party API with a key. Each integration is optional, and `/api/status` tells the app what's live.

### Why these providers (verified December 2026)

| Need | Provider | Why |
|---|---|---|
| **Train / subway / Shinkansen routing** | **NAVITIME Route (totalnavi)** | Google's Directions/Routes APIs **do not return transit routes in Japan** (Japanese transit partners are excluded, so requests return `ZERO_RESULTS`). NAVITIME is a Japanese provider with timetable-based routing, fares, station numbering, platforms (`start_platform`/`goal_platform`) and exits (`gateway`). |
| Nearby places, address search, walking/driving | **Google Maps Platform** (Places API New, Geocoding, Routes) | Best POI coverage in Japan, with English names, ratings, hours and payment info. |
| Translation | **DeepL** or **Google Cloud Translation** (Claude as fallback) | High-quality EN⇄JA. |
| AI concierge, camera/menu/sign translation | **Anthropic Claude** (`claude-opus-5-5` by default) | Conversational help, with the **web search tool** for current businesses, hours and disruptions; vision for photos. |
| Exchange rates | **Frankfurter** (ECB reference rates) | Free, no key. |
| Maps | **OpenStreetMap** tiles via Leaflet | Free with attribution; viewed tiles are cached for offline. |

### Step by step

1. **NAVITIME (live trains)**
   - Easiest: create a RapidAPI account, subscribe to **"NAVITIME Route(totalnavi)"**, and copy your key into `RAPIDAPI_KEY`.
   - Note: marketplace results come back in **Japanese only** (station names in kanji). English output (`lang=en`) needs a direct NAVITIME contract with the multilingual option. Set `NAVITIME_BASE_URL=https://{HOST}/{CID}/v1` from your contract.
   - NAVITIME doesn't provide technical support to RapidAPI users. The parser in `server/navitime.ts` is defensive: anything missing shows as "Not verified". Run a few searches after subscribing and adjust field names if your plan's response differs.
2. **Google Maps Platform**
   - In Google Cloud Console, create a project, enable billing, and enable **Places API (New)**, **Geocoding API** and **Routes API**.
   - Create an API key and **restrict it to those three APIs**. Because it's a server key, restrict it by IP address if your host has a fixed IP. Put it in `GOOGLE_MAPS_API_KEY`.
   - Set **budget alerts** and per-API quotas (for example, 1,000 Places requests a day) so a bug can't run up a bill.
3. **Translation**: set `DEEPL_API_KEY` (free keys end in `:fx`) **or** `GOOGLE_TRANSLATE_API_KEY` (enable Cloud Translation API). If neither is set but Claude is, Claude translates and also returns romaji.
4. **Claude**: create a key at console.anthropic.com and set `ANTHROPIC_API_KEY`. The default model is `claude-opus-5-5`. For a much cheaper concierge, set `ANTHROPIC_MODEL=claude-haiku-5-5`. Server-side refusal fallbacks are enabled (`fallbacks: "default"`).
5. Restart the server. **Settings → Connected services** in the app shows what's live.

The server also includes per-IP rate limits, input validation, an 8 MB upload cap, no request logging of user content and no database.

---

## 4. Estimated monthly costs

Prices checked December 2026. Always confirm on each provider's pricing page.

| Service | Price | Free allowance |
|---|---|---|
| NAVITIME via RapidAPI | Basic free (500 req/mo) · Pro $200 (5,000) · Ultra $300 (10,000, then $0.05/req) | 500 req/mo |
| Google Places Nearby/Text Search, *Enterprise + Atmosphere* fields (rating, hours, price, payment) | $40 / 1,000 | 1,000 / mo |
| Google Geocoding | $5 / 1,000 | 10,000 / mo |
| Google Routes (Essentials) | $5 / 1,000 | 10,000 / mo |
| Google Cloud Translation | $20 / 1M characters | 500,000 chars / mo |
| Claude Opus 5.5 | $4 input / $20 output per 1M tokens | — |
| Claude Haiku 5.5 (budget option) | $0.10 / $0.50 per 1M tokens | — |
| Claude web search | $10 / 1,000 searches | — |
| Hosting (Render / Railway / Fly) | $0–25 | — |

**Scenario A: your own trip** (2 travellers, 2 weeks, about 300 route searches, 300 place searches, 300 AI questions, 100 photos):
NAVITIME **$0** (Basic) · Google **$0** (inside free caps) · Translation **$0** · Claude Opus ≈ **$13** chat + **$5** web search + **$3** photos · hosting **$0–7**. **Total ≈ $20–30.** With Haiku 5.5 the Claude line drops to about $6, mostly search fees.

**Scenario B: 1,000 monthly active travellers** (≈20k route searches, 20k place searches, 15k AI questions, 3k photos, 5M translated characters):
NAVITIME ≈ **$800** (Ultra + overage; a direct contract may be cheaper) · Places ≈ **$760** · Geocoding/Routes ≈ **$0–50** · Translation ≈ **$90** · Claude Opus ≈ **$650** + web search ≈ **$225** + photos ≈ **$85** · hosting ≈ **$25**. **Total ≈ $2,700/month** (≈ $1,900 with Haiku 5.5 for chat).

Ways to cut cost: drop `places.paymentOptions` from the field mask in `server/index.ts`, which moves Places to Enterprise at $35/1,000. Cache place results per area. Use Haiku for chat and Opus only for photos.

---

## 5. Deployment

The server serves the built app and the API from one origin, which is the simplest and most secure setup.

**Render (recommended, about 5 minutes)**
1. Push this folder to a GitHub repository.
2. On render.com, choose **New → Blueprint** and pick the repository (it reads `render.yaml`).
3. Add your keys under **Environment**. Deploy, and you get an `https://…onrender.com` URL.

**Docker (any host: Fly.io, Railway, Cloud Run, a VPS)**
```bash
docker build -t japanstep .
docker run -p 8787:8787 --env-file .env japanstep
```

**Static-only (no live APIs):** `npm run build:static`, then upload `dist/` to Netlify, Vercel, GitHub Pages or S3. Everything except the live services works.

**Split hosting:** build the frontend with `VITE_API_BASE=https://your-api.example.com npm run build`, and set `ALLOWED_ORIGIN` on the server.

HTTPS is required for location, camera, microphone and installing the app. All the hosts above provide it.

---

## 6. Install on iPhone and Android

**iPhone / iPad (Safari)**
1. Open your JapanStep URL in **Safari**.
2. Tap the **Share** button (square with an arrow).
3. Choose **Add to Home Screen**, then tap **Add**.
4. Open JapanStep from the home screen. It runs full-screen and works offline.
5. When asked, allow **Location** (for "near me" and directions) and **Camera** (for sign/menu translation).

**Android (Chrome)**
1. Open the URL in **Chrome**.
2. Tap **Install app** in the banner, or **⋮ menu → Install app / Add to Home screen**.
3. Open it from your home screen or app drawer.

**Before you fly:** open the app once on Wi-Fi, save your hotel (with its Japanese address), save the routes you'll need, star the phrases you'll use, and view your hotel area on the map so the map tiles get cached.

---

## 7. Features: completed and limitations

### ✅ Completed

**Phase 1: Core travel assistant**
- Home dashboard: Japan time plus your phone's time, current area (on tap), big "Where would you like to go?" search (type, **speak**, **paste an address or Google Maps link**, or coordinates), 15 large shortcuts, recent searches, journey-in-progress card.
- Destination search: offline gazetteer of major stations and landmarks (English, Japanese and aliases such as "Ota City" or "Hachiko"), Google Maps link parsing, live geocoding when configured.
- Route options with 9 preferences: easiest (default), fastest, cheapest, fewest transfers, least walking, luggage-friendly, wheelchair, taxi, walking. Each shows time, **yen and USD** fare, walking distance, transfers, a luggage score and step-free status.
- **Step-by-step navigation**: one big current instruction; line colour and symbol; station names in English and Japanese with station numbers (JB10, KK17…); direction; train type; platform, times, stops, exit and IC-card status, each marked verified or not; signs to look for in Japanese; a "show staff" phrase on each step; Next / Previous / Repeat (spoken) / Show me on the map / I need help; whole-journey view; optional spoken steps and vibration; progress survives reloads.
- Hotel management: multiple stays (hotel, Airbnb, residence) with English and Japanese address, dates, contact, reservation, nearest station and notes. A persistent **Hotel** tab ("Take me home"), a full-screen **Japanese taxi card**, call button and "I'm here now" location capture. Works offline.
- Translation: EN⇄JA text and voice (live provider, otherwise the offline phrasebook), audio playback, large-screen display, save phrases. 74 built-in phrases in 9 categories.
- Nearby places: 18 categories (restaurants, ramen, sushi, coffee, konbini, pharmacies, malls, clothing, attractions, bars, nightlife, restrooms, ATMs, hospitals, police, stations, luggage lockers, currency exchange), list and map views, distance, walking time, open/closed, rating, price, payment, hours and directions.

**Phase 2: Intelligent assistance**
- AI travel concierge (Claude with live web search, given your hotel, journey and area). Without a key, a built-in offline helper answers common questions and links to the right tool.
- Voice input in search, translation and the concierge, plus spoken output everywhere.
- Camera translation of signs, departure boards and **menus** (dish list with English names, prices and allergen notes).
- Navigation recovery: am I on the right train, missed stop, missed train, wrong train, lost, can't find platform or exit, buying tickets, talking to staff. Each comes with steps, a Japanese message pre-filled with your destination, and "Recalculate from here".
- Airport guides for **Narita, Haneda and Kansai**: arrival, immigration, baggage, customs, cash, SIM/eSIM, IC cards, trains, buses, city transfer options with luggage ratings, and returning.

**Phase 3: Complete travel companion**
- Trip planner: dates, flights, accommodation, daily itineraries (check-off items, one-tap "Go"), **generated day plans** by city, interests, time, walking level and budget, **ordered geographically**, plus reservations, shopping list, saved destinations, budget and notes.
- Expense tracker with categories, budget progress and USD equivalents.
- Currency converter with the daily ECB rate (cached, with a labelled fallback).
- Offline: service worker caches the app; IndexedDB stores hotels, routes, phrases, trip, expenses and settings. An "Saved offline" centre labels what is cached and how old it is, and an offline banner appears when you lose connection.
- Emergency: one-tap 110/119, helplines, embassies (US, UK, Canada, Australia) with taxi cards, lost passport, lost luggage, earthquake/tsunami safety, Japanese emergency messages, and "show my location in Japanese".
- Culture and etiquette: 11 topics, with relevant tips shown automatically during a journey (for example, escalator side at transfers, IC cards at ticket steps).
- Customisation: light/dark/auto theme, 3 text sizes, choose and reorder home shortcuts, voice/vibration/luggage defaults, erase-all-data.

### ⚠️ Limitations (please read)
- **Live train routing needs NAVITIME.** Without it, in-app train steps exist only for the 5 test journeys (curated reference routes, clearly badged, platforms and times unverified). Other trips get taxi and walking estimates plus a one-tap hand-off to Google Maps or NAVITIME for live transit. The app does not invent train routes.
- RapidAPI NAVITIME returns **Japanese** station names. English names need a direct contract or a translation pass.
- **Platform, exit and step-free data** depend on what NAVITIME returns for each route and are often missing. JapanStep shows "Not verified" rather than guessing.
- **Real-time disruptions** aren't integrated as a separate feed. Ask the concierge (it uses web search) or watch station boards.
- "English-language availability" for places isn't provided by Google, so live places show it as unknown. Demo places are fictional and marked **DEMO**.
- **Offline maps:** OpenStreetMap's tile policy forbids bulk downloads, so only areas you've viewed are cached. Use Google Maps' own offline areas for full offline maps.
- Voice input depends on the browser: Chrome on Android and Safari on iOS work, and most need internet. Vibration isn't available on iPhone.
- Short Google Maps links (`maps.app.goo.gl`) can't be expanded offline. Type the place name instead.
- Itinerary generation uses the built-in landmark list (Tokyo, Kyoto, Osaka, Nara) and doesn't check opening hours. Ask the concierge to refine.
- Reference fares, times and airport details were researched in December 2026 and are approximate.
- Fixed numbers (110, 119, helplines, embassies) were checked in December 2026. Verify before relying on them.

---

## 8. Testing

```bash
npm test          # unit tests: scenarios, ranking, offline planning, link parsing, NAVITIME parser
npm run typecheck # client + server TypeScript
```

The test scenarios from the brief:

| Scenario | How to try it | Status |
|---|---|---|
| Narita Airport → Haneda (Ota City) | Trains & Subway → test journeys | ✅ Reference route (bus + rail options) |
| Haneda Airport → Shibuya | Trains & Subway | ✅ Keikyu + Yamanote, or Limousine Bus (luggage) |
| Shinjuku → Akihabara | Trains & Subway | ✅ JB line, 9 stops, Electric Town Exit |
| Tokyo → Osaka by Shinkansen | Trains & Subway | ✅ Nozomi + JR Kyoto Line, oversized-baggage rule |
| Osaka → Kyoto | Trains & Subway | ✅ JR Special Rapid or Hankyu |
| Nearest pharmacy | Home → Pharmacies | ✅ Live with Google key, otherwise labelled demo |
| Returning to saved accommodation | Hotel tab | ✅ Directions + taxi card, works offline |
| Recovering from a missed train | Journey → I need help | ✅ Steps + Japanese staff message + recalculate |
| Translating a menu | Translate → Camera → Menu | ✅ Needs the Claude key |
| Limited connectivity | Go offline | ✅ Offline banner, saved data, phrasebook, emergency |
| Wrong input / denied permissions / API down | Type nonsense, deny location, remove keys | ✅ Friendly messages and labelled fallbacks |

*JapanStep is a travel aid, not an authority. Always follow station signs, staff instructions and official announcements.*
