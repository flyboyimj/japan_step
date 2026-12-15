import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchBox from '../components/SearchBox';
import { SHORTCUTS } from '../components/shortcuts';
import { Card, Notice } from '../components/ui';
import { useLocation, nearestCity, isInJapan, fmtDistance, lastKnownLocation } from '../lib/geo';
import TopNearby from '../components/TopNearby';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/storage';
import type { JourneyOption } from '../lib/types';
import { useApiStatus } from '../lib/hooks';

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function Home() {
  const nav = useNavigate();
  const { settings } = useSettings();
  const { state, request } = useLocation();
  const now = useClock();
  const status = useApiStatus();
  const [active] = useStored<JourneyOption | null>('activeJourney', null);
  const [recent] = useStored<string[]>('recentSearches', []);

  const jpTime = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Tokyo', hour: 'numeric', minute: '2-digit' });
  const jpDate = now.toLocaleDateString('en-US', { timeZone: 'Asia/Tokyo', weekday: 'short', month: 'short', day: 'numeric' });
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const city = state.status === 'ok' ? nearestCity(state.coord) : null;
  // Top places near you need your location, so ask for it here (once per visit).
  useEffect(() => {
    if (state.status === 'idle') request();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const here = state.status === 'ok' ? state.coord : lastKnownLocation()?.coord;
  const topCenter = here && isInJapan(here) ? here : null;

  return (
    <div className="space-y-5 px-4 pt-4">
      <section className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-sumi/60 dark:text-washi/60">Japan time · {jpDate}</p>
          <p className="text-4xl font-extrabold tracking-tight">{jpTime}</p>
          {localTz !== 'Asia/Tokyo' && (
            <p className="text-xs text-sumi/50 dark:text-washi/50">Your phone: {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</p>
          )}
        </div>
        <button onClick={request} className="max-w-[55%] rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 px-3 py-2 text-right">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-sumi/50 dark:text-washi/50">You are near</span>
          <span className="block font-bold leading-tight">
            {state.status === 'ok'
              ? isInJapan(state.coord) && city && city.distanceM < 60000
                ? `${city.name} (${city.ja})`
                : 'Outside Japan'
              : state.status === 'locating'
                ? 'Locating…'
                : state.status === 'denied'
                  ? 'Location off'
                  : '📍 Find me'}
          </span>
          {state.status === 'ok' && <span className="block text-[11px] text-sumi/50 dark:text-washi/50">±{fmtDistance(state.accuracy)}</span>}
        </button>
      </section>

      {state.status === 'denied' && (
        <Notice tone="warn">Location permission is off. You can still search by name, or enable location in your browser settings for "near me" features.</Notice>
      )}

      <section>
        <h2 className="mb-2 text-xl font-bold">Where would you like to go?</h2>
        <SearchBox onSubmit={(q) => nav(`/go?q=${encodeURIComponent(q)}`)} />
        {recent.length > 0 && (
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {recent.slice(0, 6).map((r) => (
              <button key={r} onClick={() => nav(`/go?q=${encodeURIComponent(r)}`)} className="shrink-0 rounded-full border border-washi-300 dark:border-sumi-600 px-3 py-1.5 text-sm">
                {r.length > 28 ? r.slice(0, 26) + '…' : r}
              </button>
            ))}
          </div>
        )}
      </section>

      {active && (
        <Card onClick={() => nav('/journey')} className="border-hinomaru/50 bg-hinomaru-light dark:bg-sumi-800">
          <p className="text-xs font-bold uppercase text-hinomaru">Journey in progress</p>
          <p className="text-lg font-bold">→ {active.to.name}</p>
          <p className="text-sm">{active.label} · tap to continue</p>
        </Card>
      )}

      {status?.places && topCenter && <TopNearby center={topCenter} label={state.status === 'ok' ? 'you' : 'your last location'} />}
      {status?.places && here && !topCenter && (
        <Notice tone="info">Top attractions and restaurants will appear here once you're in Japan.</Notice>
      )}

      {status && !status.online && (
        <Notice tone="info">
          Demo mode: live routing, places and AI need the JapanStep server with API keys (see README). Try a reference journey under <b>Trains &amp; Subway</b>.
        </Notice>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold">Shortcuts</h2>
          <button onClick={() => nav('/settings#shortcuts')} className="text-sm font-semibold text-hinomaru">
            Customize
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {settings.shortcuts.map((id) => {
            const s = SHORTCUTS[id];
            if (!s) return null;
            const tone = s.tone === 'red' ? 'bg-hinomaru text-white border-hinomaru' : s.tone === 'dark' ? 'bg-sumi text-white border-sumi dark:bg-washi dark:text-sumi' : 'bg-white dark:bg-sumi-800 border-washi-200 dark:border-sumi-600';
            return (
              <button key={id} onClick={() => nav(s.to)} className={`flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center active:scale-95 transition ${tone}`}>
                <span className="text-3xl leading-none">{s.icon}</span>
                <span className="text-[13px] font-bold leading-tight">{s.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 pb-4">
        <Card onClick={() => nav('/concierge')}>
          <p className="text-2xl">💬</p>
          <p className="font-bold">Ask the Concierge</p>
          <p className="text-xs text-sumi/60 dark:text-washi/60">"How do I get back to my hotel?"</p>
        </Card>
        <Card onClick={() => nav('/offline')}>
          <p className="text-2xl">📦</p>
          <p className="font-bold">Saved offline</p>
          <p className="text-xs text-sumi/60 dark:text-washi/60">Hotels, routes, phrases, emergency</p>
        </Card>
      </section>
      <p className="pb-2 text-center text-xs text-sumi/40 dark:text-washi/40">JapanStep — Explore Japan. One step at a time.</p>
    </div>
  );
}
