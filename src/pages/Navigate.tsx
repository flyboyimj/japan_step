import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SearchBox from '../components/SearchBox';
import RouteTimeline from '../components/RouteTimeline';
import TopNearby from '../components/TopNearby';
import { Btn, Card, LineChip, Notice, PageHeader, ProvenanceBadge, ShowCard, Sheet, usd, yen } from '../components/ui';
import { useLocation, fmtDistance, lastKnownLocation, googleMapsDirectionsUrl, googleMapsSearchUrl, parseMapsLink } from '../lib/geo';
import { planJourney, resolveDestination, type Place0 } from '../lib/routing';
import { rankOptions } from '../data/journeys';
import { STATIONS, nearestStation, stationByName } from '../data/stations';
import type { Accommodation, JourneyOption, RoutePreference } from '../lib/types';
import { useStored } from '../lib/storage';
import { useFx, useApiStatus } from '../lib/hooks';

// Routes screen shows trains only; these just change the order.
const PREFS: { id: RoutePreference; label: string; icon: string }[] = [
  { id: 'fastest', label: 'Fastest', icon: '⚡' },
  { id: 'cheapest', label: 'Cheapest', icon: '💴' },
  { id: 'fewest_transfers', label: 'Fewest transfers', icon: '🔁' },
];

export default function Navigate() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const fx = useFx();
  const status = useApiStatus();
  const live = !!(status?.places || status?.geocode);
  const loc = useLocation();
  const [hotels] = useStored<Accommodation[]>('hotels', []);
  const [, setActive] = useStored<JourneyOption | null>('activeJourney', null);
  const [saved, setSaved] = useStored<JourneyOption[]>('savedRoutes', []);
  const [, setRecent] = useStored<string[]>('recentSearches', []);

  const q = params.get('q') ?? '';
  const fromParam = params.get('from');
  const [candidates, setCandidates] = useState<Place0[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [dest, setDest] = useState<Place0 | null>(null);
  const [from, setFrom] = useState<Place0 | null>(null);
  const [pickFrom, setPickFrom] = useState(false);
  const [fromText, setFromText] = useState('');
  const manualFrom = useRef(false);
  const [fromMatches, setFromMatches] = useState<Place0[] | null>(null);
  const [fromMsg, setFromMsg] = useState<string | null>(null);
  const [pref, setPref] = useState<RoutePreference>('fastest');
  const [options, setOptions] = useState<JourneyOption[] | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState<null | { ja: string; en: string }>(null);
  const [openRoute, setOpenRoute] = useState<string | null>(null);

  // Resolve origin: explicit ?from=Station, else current location.
  useEffect(() => {
    const flat = Number(params.get('flat'));
    const flng = Number(params.get('flng'));
    if (params.get('flat') && Number.isFinite(flat) && Number.isFinite(flng)) {
      manualFrom.current = true;
      const c = { lat: flat, lng: flng };
      setFrom({ name: params.get('fname') || 'Starting point', coord: c, station: nearestStation(c), source: 'place' });
      return;
    }
    if (!fromParam && manualFrom.current) return;
    if (fromParam) {
      const s = stationByName(fromParam);
      if (s) setFrom({ name: `${s.en} Station`, nameJa: `${s.ja}駅`, coord: s.coord, station: s, source: 'gazetteer' });
      return;
    }
    if (loc.state.status === 'ok') {
      const c = loc.state.coord;
      setFrom({ name: 'My location', coord: c, station: nearestStation(c), source: 'location' });
    } else if (loc.state.status === 'idle') {
      loc.request();
    } else if (loc.state.status === 'denied' || loc.state.status === 'unavailable') {
      const last = lastKnownLocation();
      if (last) setFrom({ name: 'Last known location', coord: last.coord, station: nearestStation(last.coord), source: 'location' });
    }
  }, [fromParam, loc.state.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Resolve destination from ?q= (or ?hotel=id / ?to=Station)
  useEffect(() => {
    setDest(null);
    setOptions(null);
    setCandidates(null);
    setMessage(null);
    const hotelId = params.get('hotel');
    const toStation = params.get('to');
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    if (params.get('lat') && Number.isFinite(lat) && Number.isFinite(lng)) {
      const coord = { lat, lng };
      setDest({ name: params.get('name') || 'Selected place', nameJa: params.get('ja') || undefined, address: params.get('addr') || undefined, coord, station: nearestStation(coord), source: 'place' });
      return;
    }
    if (hotelId) {
      const h = hotels.find((x) => x.id === hotelId);
      if (h) {
        setDest({ name: h.name, nameJa: h.addressJa || undefined, coord: h.coord, station: h.nearestStation ? stationByName(h.nearestStation.replace(/ Station$/i, '')) : h.coord ? nearestStation(h.coord) : undefined, source: 'saved' });
        return;
      }
    }
    if (toStation) {
      const s = stationByName(toStation);
      if (s) {
        setDest({ name: `${s.en} Station`, nameJa: `${s.ja}駅`, coord: s.coord, station: s, source: 'gazetteer' });
        return;
      }
    }
    if (!q) return;
    setRecent((r) => [q, ...r.filter((x) => x !== q)].slice(0, 10));
    let alive = true;
    setBusy(true);
    resolveDestination(q, from?.coord).then((r) => {
      if (!alive) return;
      setBusy(false);
      if (r.results.length === 1) setDest(r.results[0]);
      else setCandidates(r.results);
      setMessage(r.message ?? null);
    });
    return () => {
      alive = false;
    };
  }, [q, params.get('hotel'), params.get('to'), params.get('lat'), params.get('lng'), hotels.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Plan once both ends are known.
  useEffect(() => {
    if (!dest || !from) return;
    let alive = true;
    setBusy(true);
    planJourney(from, dest, { luggage: pref === 'luggage' }).then((r) => {
      if (!alive) return;
      setOptions(r.options);
      setNotices(r.notices);
      setBusy(false);
    });
    return () => {
      alive = false;
    };
  }, [dest, from]); // eslint-disable-line react-hooks/exhaustive-deps

  // Trains only. If no train route exists (e.g. it's a short walk), fall back to the walking route.
  const ranked = useMemo(() => {
    if (!options) return [];
    const seen = new Set<string>();
    const trains = options.filter((o) => {
      if ((o.mode !== 'transit' && o.mode !== 'bus') || o.id === 'handoff') return false;
      const key = `${o.label}|${o.durationMin.value}|${o.fareJpy.value}`; // NAVITIME sometimes repeats a route
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (trains.length) return rankOptions(trains, pref).slice(0, 3);
    return options.filter((o) => o.mode === 'walk' || o.id === 'handoff').slice(0, 1);
  }, [options, pref]);

  const start = (o: JourneyOption) => {
    setActive(o);
    try {
      localStorage.setItem('js:journeyStep', '0');
    } catch {
      /* ignore */
    }
    nav('/journey');
  };

  const saveOffline = (o: JourneyOption) => setSaved((s) => [{ ...o, provenance: o.provenance }, ...s.filter((x) => !(x.id === o.id && x.to.name === o.to.name))].slice(0, 30));

  return (
    <div>
      <PageHeader title="Navigate" subtitle="Step-by-step directions anywhere in Japan" />
      <div className="space-y-4 px-4">
        <SearchBox key={q} initial={q} onSubmit={(v) => setParams({ q: v })} />

        {/* FROM */}
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase text-sumi/50 dark:text-washi/50">From</p>
              <p className="truncate font-bold">
                {from ? from.name : loc.state.status === 'locating' ? 'Finding your location…' : 'Choose a starting point'}
              </p>
              {from?.station && from.source === 'location' && (
                <p className="text-xs text-sumi/60 dark:text-washi/60">Nearest major station in app: {from.station.en}</p>
              )}
            </div>
            <Btn variant="secondary" onClick={() => setPickFrom(true)} className="shrink-0 !min-h-[44px] text-sm">
              Change
            </Btn>
          </div>
          {loc.state.status === 'denied' && !from && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">Location permission denied — pick a starting station instead.</p>}
        </Card>

        {/* TO */}
        {dest && (
          <Card>
            <p className="text-xs font-bold uppercase text-sumi/50 dark:text-washi/50">To</p>
            <p className="text-lg font-bold">{dest.name}</p>
            {dest.nameJa && <p className="font-jp text-sumi/70 dark:text-washi/70">{dest.nameJa}</p>}
            {dest.address && <p className="text-xs text-sumi/60 dark:text-washi/60">{dest.address}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {dest.nameJa && (
                <Btn variant="secondary" className="!min-h-[44px] text-sm" onClick={() => setShow({ ja: dest.nameJa!, en: dest.name })}>
                  🪧 Show in Japanese
                </Btn>
              )}
              {candidates && candidates.length > 1 && (
                <Btn variant="secondary" className="!min-h-[44px] text-sm" onClick={() => { setDest(null); setOptions(null); }}>
                  ↩︎ Pick a different match
                </Btn>
              )}
            </div>
          </Card>
        )}

        {dest && !from && loc.state.status !== 'locating' && (
          <Btn className="w-full" onClick={() => setPickFrom(true)}>
            📍 Choose where you're starting from to see routes
          </Btn>
        )}
        {message && <Notice tone="warn">{message}</Notice>}
        {q && !dest && !busy && candidates && candidates.length === 0 && !live && !parseMapsLink(q)?.shortLink && (
          <div className="grid gap-2">
            <a
              href={googleMapsDirectionsUrl({ name: q }, 'transit', from?.coord)}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[56px] items-center justify-center rounded-2xl bg-hinomaru px-4 text-center font-bold text-white"
            >
              🧭 Directions to “{q}” in Google Maps ↗
            </a>
            <a href={googleMapsSearchUrl(q)} target="_blank" rel="noreferrer" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-washi-100 dark:bg-sumi-700 px-4 text-center font-semibold">
              🔎 Search “{q}” in Google Maps ↗
            </a>
          </div>
        )}
        {busy && <p className="py-4 text-center text-sumi/60 dark:text-washi/60">Working it out…</p>}

        {candidates && candidates.length > 1 && !dest && (
          <div className="space-y-2">
            <p className="font-bold">Which one did you mean?</p>
            {candidates.map((c, i) => (
              <Card key={i} onClick={() => setDest(c)}>
                <p className="font-bold">{c.name}</p>
                {c.nameJa && <p className="font-jp text-sm text-sumi/70 dark:text-washi/70">{c.nameJa}</p>}
                <p className="text-xs text-sumi/60 dark:text-washi/60">
                  {c.address ?? (c.station ? `Near ${c.station.en} Station` : '')} {c.source === 'gazetteer' ? '· built-in list' : '· live search'}
                </p>
              </Card>
            ))}
          </div>
        )}

        {!q && !dest && (
          <div className="space-y-2">
            <p className="font-bold">Popular</p>
            <div className="flex flex-wrap gap-2">
              {hotels.map((h) => (
                <button key={h.id} onClick={() => setParams({ hotel: h.id })} className="rounded-full bg-sumi px-3 py-2 text-sm font-semibold text-white dark:bg-washi dark:text-sumi">
                  🏨 {h.name}
                </button>
              ))}
              {['Shibuya', 'Akihabara', 'Senso-ji', 'Tokyo Tower', 'Kyoto', 'Dotonbori', 'Fushimi Inari'].map((p) => (
                <button key={p} onClick={() => setParams({ q: p })} className="rounded-full border border-washi-300 dark:border-sumi-600 px-3 py-2 text-sm font-semibold">
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {options && (
          <>
            {notices.map((n, i) => (
              <Notice key={i} tone="warn">
                {n}
              </Notice>
            ))}
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {PREFS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPref(p.id)}
                  className={`shrink-0 rounded-full px-3 py-2 text-sm font-bold ${pref === p.id ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}
                >
                  {p.icon} {p.label}
                </button>
              ))}
            </div>
            {ranked.length === 0 && <Notice tone="info">No train route found. Check the destination or choose a different starting point.</Notice>}
            {ranked.map((o, i) => (
              <Card key={o.id} className={i === 0 ? 'border-2 border-hinomaru' : ''}>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  {i === 0 && <span className="rounded-md bg-hinomaru px-2 py-0.5 text-[11px] font-bold text-white">BEST: {PREFS.find((p) => p.id === pref)?.label.toUpperCase()}</span>}
                  <ProvenanceBadge p={o.provenance} />
                </div>
                <p className="text-lg font-bold leading-tight">{o.label}</p>
                <p className="text-sm text-sumi/70 dark:text-washi/70">{o.summary}</p>
                {o.lines && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {o.lines.map((l) => (
                      <LineChip key={l.name} name={l.name} color={l.color} symbol={l.symbol} />
                    ))}
                  </div>
                )}
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <Stat label="Time" value={o.durationMin.value != null ? `${o.durationMin.value} min` : '—'} approx={!o.durationMin.verified} />
                  <Stat label="Fare" value={yen(o.fareJpy.value)} sub={o.fareJpy.value ? usd(o.fareJpy.value, fx.rate) : undefined} approx={!o.fareJpy.verified} />
                  <Stat label="Walk" value={fmtDistance(o.walkM.value)} approx={!o.walkM.verified} />
                  <Stat label="Transfers" value={o.transfers.value != null ? String(o.transfers.value) : '—'} />
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-sumi/60 dark:text-washi/60">
                  <span>🧳 Luggage {'●'.repeat(o.luggageScore)}{'○'.repeat(5 - o.luggageScore)}</span>
                  <span>♿ {o.stepFree.value == null ? 'Accessibility unknown' : o.stepFree.value ? 'Step-free possible' : 'Not step-free'}</span>
                </div>
                {o.mode === 'transit' && o.provenance === 'live' && (
                  (i === 0 && openRoute == null) || openRoute === o.id ? (
                    <>
                      <RouteTimeline option={o} />
                      {i !== 0 && (
                        <button className="text-sm font-semibold underline" onClick={() => setOpenRoute(null)}>
                          Hide route
                        </button>
                      )}
                    </>
                  ) : (
                    <button className="mt-2 text-sm font-semibold text-hinomaru underline" onClick={() => setOpenRoute(o.id)}>
                      Show the route stop by stop
                    </button>
                  )
                )}
                <p className="mt-2 text-xs text-sumi/50 dark:text-washi/50">{o.sourceNote}</p>
                {o.externalLinks && (
                  <div className="mt-3 flex flex-col gap-2">
                    {o.externalLinks.map((l) => (
                      <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="rounded-2xl bg-sumi px-4 py-3 text-center font-semibold text-white dark:bg-washi dark:text-sumi">
                        {l.label} ↗
                      </a>
                    ))}
                  </div>
                )}
                {o.id !== 'handoff' && (
                  <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                    <Btn onClick={() => start(o)}>Start step-by-step ▶</Btn>
                    <Btn variant="secondary" onClick={() => saveOffline(o)} ariaLabel="Save route for offline">
                      {saved.some((s) => s.id === o.id && s.to.name === o.to.name) ? '✓ Saved' : '⬇︎ Save'}
                    </Btn>
                  </div>
                )}
              </Card>
            ))}
            {dest?.coord && status?.places && (
              <div className="space-y-4 border-t border-washi-200 pt-4 dark:border-sumi-700">
                <TopNearby center={dest.coord} label={dest.name} seeAll />
              </div>
            )}
            <p className="text-center text-xs text-sumi/50 dark:text-washi/50">
              Fares shown in yen and US dollars ({fx.stale ? 'saved rate' : 'today\'s rate'} ¥{fx.rate.toFixed(1)} = $1).
            </p>
          </>
        )}
      </div>

      <Sheet open={pickFrom} onClose={() => setPickFrom(false)} title="Starting point">
        <div className="space-y-2">
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!fromText.trim()) return;
              setFromMsg('Searching…');
              setFromMatches(null);
              const r = await resolveDestination(fromText.trim(), from?.coord ?? dest?.coord);
              const ok = r.results.filter((x) => x.coord);
              setFromMsg(ok.length ? null : r.message ?? `Couldn't find "${fromText}".`);
              const choose = (c: Place0) => {
                setParams((p) => {
                  p.delete('from');
                  return p;
                });
                manualFrom.current = true;
                setFrom(c);
                setFromMatches(null);
                setPickFrom(false);
              };
              if (ok.length === 1) choose(ok[0]);
              else setFromMatches(ok);
            }}
          >
            <input
              aria-label="Type a starting place"
              value={fromText}
              onChange={(e) => setFromText(e.target.value)}
              placeholder="Type a hotel, station, area or address"
              className="min-h-[52px] min-w-0 flex-1 rounded-2xl border border-washi-300 dark:border-sumi-600 bg-white dark:bg-sumi-800 px-4"
            />
            <Btn type="submit">Go</Btn>
          </form>
          {fromMsg && <p className="text-sm opacity-70">{fromMsg}</p>}
          {fromMatches?.map((c, k) => (
            <button
              key={k}
              onClick={() => {
                setParams((p) => {
                  p.delete('from');
                  return p;
                });
                manualFrom.current = true;
                setFrom(c);
                setFromMatches(null);
                setPickFrom(false);
              }}
              className="block w-full rounded-xl bg-washi-100 dark:bg-sumi-700 px-3 py-2 text-left"
            >
              <span className="font-semibold">{c.name}</span>
              <span className="block text-xs opacity-60">{c.address ?? c.nameJa ?? (c.station ? `Near ${c.station.en} Station` : '')}</span>
            </button>
          ))}
          <Btn
            className="w-full"
            onClick={() => {
              setPickFrom(false);
              manualFrom.current = false;
              setParams((p) => {
                p.delete('from');
                return p;
              });
              loc.request();
              if (loc.state.status === 'ok') setFrom({ name: 'My location', coord: loc.state.coord, station: nearestStation(loc.state.coord), source: 'location' });
            }}
          >
            📍 Use my current location
          </Btn>
          {hotels.map((h) => (
            <Btn
              key={h.id}
              variant="secondary"
              className="w-full"
              onClick={() => {
                manualFrom.current = true;
                setFrom({ name: h.name, nameJa: h.addressJa, coord: h.coord, station: h.nearestStation ? stationByName(h.nearestStation.replace(/ Station$/i, '')) : undefined, source: 'saved' });
                setPickFrom(false);
              }}
            >
              🏨 {h.name}
            </Btn>
          ))}
          <p className="pt-2 text-sm font-bold">Stations</p>
          <div className="grid grid-cols-2 gap-2">
            {STATIONS.map((s) => (
              <button
                key={s.en}
                onClick={() => {
                  setParams((p) => {
                    p.set('from', s.en);
                    return p;
                  });
                  setPickFrom(false);
                }}
                className="rounded-xl bg-washi-100 dark:bg-sumi-700 px-3 py-2 text-left text-sm"
              >
                <span className="font-semibold">{s.en}</span>
                <span className="block font-jp text-xs opacity-70">
                  {s.ja} {s.code}
                </span>
              </button>
            ))}
          </div>
        </div>
      </Sheet>
      {show && <ShowCard ja={show.ja} en={show.en} sub="ここに行きたいです (I want to go here)" onClose={() => setShow(null)} />}
    </div>
  );
}

function Stat({ label, value, sub, approx }: { label: string; value: string; sub?: string; approx?: boolean }) {
  return (
    <div className="rounded-xl bg-washi-100 dark:bg-sumi-700 px-1 py-2">
      <p className="text-[10px] font-bold uppercase text-sumi/50 dark:text-washi/50">{label}</p>
      <p className="font-bold leading-tight">
        {approx && value !== '—' ? '~' : ''}
        {value}
      </p>
      {sub && <p className="text-[11px] text-sumi/60 dark:text-washi/60">{sub}</p>}
    </div>
  );
}
