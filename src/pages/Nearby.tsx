import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Btn, Card, Empty, Notice, PageHeader, ProvenanceBadge, ShowCard } from '../components/ui';
import MapView from '../components/MapView';
import { CATEGORIES, categoryById, demoPlaces } from '../data/places';
import { api, getStatus } from '../lib/api';
import { fmtDistance, googleMapsSearchUrl, haversineM, lastKnownLocation, useLocation, walkMinutes } from '../lib/geo';
import type { LatLng, Place } from '../lib/types';

export default function Nearby() {
  const { cat = 'restaurant' } = useParams();
  const nav = useNavigate();
  const category = categoryById(cat) ?? CATEGORIES[0];
  const { state, request } = useLocation();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState<null | { ja: string; en: string; sub?: string }>(null);
  const [area, setArea] = useState('');
  const [areaCenter, setAreaCenter] = useState<LatLng | null>(null);

  const here: LatLng | null = state.status === 'ok' ? state.coord : null;
  const fallback = !here ? lastKnownLocation()?.coord ?? null : null;
  const center = here ?? areaCenter ?? fallback;

  useEffect(() => {
    if (state.status === 'idle') request();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!center) return;
    let alive = true;
    (async () => {
      setBusy(true);
      setNotice(null);
      const st = await getStatus();
      let result: Place[] | null = null;
      if (st.places) {
        try {
          const r = await api.places(category.id, center, category.query);
          result = r.places.map((p) => ({ ...p, distanceM: p.distanceM ?? Math.round(haversineM(center, p.coord)) })).sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
        } catch (e) {
          setNotice(`Live places search failed (${(e as Error).message}). Showing demo data.`);
        }
      }
      if (!result) {
        if (!st.places && !notice) setNotice('Live places are not configured, so these are DEMO places — not real businesses. Use "Search Google Maps" for real results.');
        result = demoPlaces(category.id, center);
      }
      if (alive) {
        setPlaces(result);
        setBusy(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [category.id, center?.lat, center?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHeader
        title={`${category.icon} ${category.label}`}
        subtitle={here ? 'Near you' : fallback ? 'Near your last known location' : 'Location needed'}
        right={
          <div className="flex rounded-full bg-washi-100 dark:bg-sumi-700 p-1 text-sm font-bold">
            {(['list', 'map'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1.5 ${view === v ? 'bg-hinomaru text-white' : ''}`}>
                {v === 'list' ? 'List' : 'Map'}
              </button>
            ))}
          </div>
        }
      />
      <div className="-mx-0 flex gap-2 overflow-x-auto px-4 pb-2">
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => nav(`/nearby/${c.id}`, { replace: true })} className={`shrink-0 rounded-full px-3 py-2 text-sm font-bold ${c.id === category.id ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      <div className="space-y-3 px-4">
        {!center && (
          <div>
            <Empty icon="📍" title={state.status === 'denied' ? 'Location permission is off' : state.status === 'locating' ? 'Finding you…' : 'Share your location to see nearby places'}>
              {state.status === 'denied' ? 'Enable location for this site in your browser settings, or search Google Maps by area name.' : 'JapanStep only uses your location on this device to find places near you.'}
            </Empty>
            <div className="grid gap-2">
              <Btn onClick={request}>📍 Use my location</Btn>
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!area.trim()) return;
                  try {
                    const g = await api.geocode(area.trim());
                    if (g.results[0]) setAreaCenter(g.results[0].coord);
                    else setNotice(`Couldn't find "${area}". Try a station or district name.`);
                  } catch {
                    setNotice('Area search needs a connection.');
                  }
                }}
              >
                <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Or type an area, e.g. Shinjuku" className="min-h-[52px] flex-1 rounded-2xl border border-washi-300 dark:border-sumi-600 bg-white dark:bg-sumi-800 px-4" />
                <Btn type="submit" variant="secondary">Search</Btn>
              </form>
            </div>
          </div>
        )}
        {notice && <Notice tone="warn">{notice}</Notice>}
        {busy && <p className="py-6 text-center opacity-60">Searching…</p>}
        {center && places && !busy && (
          <>
            {view === 'map' ? (
              <MapView
                height={420}
                me={here ?? undefined}
                markers={places.map((p, i) => ({ id: p.id, coord: p.coord, label: p.name, short: String(i + 1), color: p.provenance === 'demo' ? '#a21caf' : '#BC002D' }))}
              />
            ) : null}
            {places.length === 0 && <Empty icon="🔍" title="Nothing found nearby">Try another category, or search by name in Navigate.</Empty>}
            {places.map((p, i) => (
              <Card key={p.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-lg font-bold leading-tight">
                      {view === 'map' && <span className="mr-1 text-hinomaru">{i + 1}.</span>}
                      {p.name}
                    </p>
                    {p.nameJa && <p className="font-jp text-sm opacity-70">{p.nameJa}</p>}
                  </div>
                  <ProvenanceBadge p={p.provenance} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  <span>🚶 {fmtDistance(p.distanceM)} · {p.distanceM != null ? `${walkMinutes(p.distanceM * 1.25)} min` : ''}</span>
                  {p.openNow != null && <span className={p.openNow ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'font-semibold text-red-700 dark:text-red-400'}>{p.openNow ? 'Open now' : 'Closed'}</span>}
                  {p.rating != null && (
                    <span>
                      ★ {p.rating} {p.ratingCount ? `(${p.ratingCount})` : ''}
                    </span>
                  )}
                  {p.priceLevel && <span>{p.priceLevel}</span>}
                  {p.englishFriendly != null && <span>{p.englishFriendly ? '🇬🇧 English OK' : 'Japanese only'}</span>}
                </div>
                {p.payment && <p className="mt-1 text-xs opacity-70">💳 {p.payment.join(' · ')}</p>}
                {p.hours && p.hours.length > 0 && (
                  <details className="mt-1 text-xs opacity-80">
                    <summary>Opening hours</summary>
                    {p.hours.map((h) => (
                      <div key={h}>{h}</div>
                    ))}
                  </details>
                )}
                {p.address && <p className="mt-1 text-xs opacity-70">{p.address}</p>}
                {p.photoUrl && <img src={p.photoUrl} alt="" className="mt-2 h-36 w-full rounded-xl object-cover" loading="lazy" />}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Btn
                    onClick={() => nav(`/go?${new URLSearchParams({ lat: p.coord.lat.toFixed(6), lng: p.coord.lng.toFixed(6), name: p.name, ...(p.nameJa ? { ja: p.nameJa } : {}), ...(p.address ? { addr: p.address } : {}) })}`)}
                    disabled={p.provenance === 'demo'}
                  >
                    Directions
                  </Btn>
                  {p.provenance === 'demo' ? (
                    <a href={googleMapsSearchUrl(category.query ?? category.label, p.coord)} target="_blank" rel="noreferrer" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-washi-100 dark:bg-sumi-700 px-3 text-center text-sm font-semibold">
                      Real results in Google Maps ↗
                    </a>
                  ) : (
                    <Btn variant="secondary" onClick={() => setShow({ ja: p.nameJa ?? p.name, en: p.name, sub: p.addressJa ?? p.address })}>
                      🪧 Show staff
                    </Btn>
                  )}
                </div>
                {p.provenance === 'demo' && <p className="mt-1 text-xs opacity-60">Directions are disabled for demo places.</p>}
              </Card>
            ))}
          </>
        )}
      </div>
      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}
