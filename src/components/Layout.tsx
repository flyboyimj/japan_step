import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApiStatus, useOnline } from '../lib/hooks';

const NAV = [
  { to: '/', label: 'Home', icon: '⌂' },
  { to: '/go', label: 'Navigate', icon: '➜' },
  { to: '/translate', label: 'Translate', icon: '文' },
  { to: '/take-me-home', label: 'Hotel', icon: '🏨' },
  { to: '/trip', label: 'My Trip', icon: '🗓' },
];

export default function Layout() {
  const online = useOnline();
  const status = useApiStatus();
  const nav = useNavigate();
  const loc = useLocation();
  const inJourney = loc.pathname.startsWith('/journey');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const h = (e: Event) => {
      setToast((e as CustomEvent<string>).detail);
      setTimeout(() => setToast(null), 3500);
    };
    window.addEventListener('js:toast', h);
    return () => window.removeEventListener('js:toast', h);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const live = status?.online && (status.transit || status.places || status.ai);
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-xl flex-col">
      <header className="sticky top-0 z-40 flex items-center gap-2 bg-washi/95 dark:bg-sumi/95 backdrop-blur px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 border-b border-washi-200 dark:border-sumi-700">
        <button onClick={() => nav('/')} className="flex items-center gap-2" aria-label="JapanStep home">
          <span className="inline-block h-6 w-6 rounded-full bg-hinomaru" />
          <span className="text-lg font-extrabold tracking-tight">JapanStep</span>
        </button>
        <span
          className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
            !online ? 'bg-slate-600 text-white' : !status ? 'bg-sky-600 text-white' : live ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-black'
          }`}
          title={!online ? 'No internet. Saved info still works.' : !status ? 'Waking up the JapanStep server (up to a minute)' : live ? 'Live services connected' : status.online ? 'Demo / reference mode — live APIs not configured' : 'Server not reachable — retrying'}
        >
          {!online ? 'OFFLINE' : !status ? 'CONNECTING…' : live ? 'LIVE' : status.online ? 'DEMO MODE' : 'RECONNECTING…'}
        </span>
        <div className="flex-1" />
        <button onClick={() => nav('/settings')} aria-label="Settings" className="h-10 w-10 rounded-full bg-washi-100 dark:bg-sumi-700 text-lg">
          ⚙︎
        </button>
        <button onClick={() => nav('/emergency')} className="h-10 rounded-full bg-hinomaru px-3 text-sm font-extrabold text-white" aria-label="Emergency assistance">
          SOS
        </button>
      </header>

      {import.meta.env.MODE === 'static' && (
        <div className="bg-sumi px-4 py-1.5 text-center text-[11px] font-semibold text-white dark:bg-washi dark:text-sumi">
          Preview build: no server, so live trains, places, AI and the exchange rate are off. Location, camera, microphone and map tiles are blocked in this preview.
        </div>
      )}

      {!online && (
        <div className="bg-slate-700 px-4 py-1.5 text-center text-xs font-semibold text-white">
          You are offline — showing saved hotels, phrases, routes and emergency info.
        </div>
      )}

      <main className={`flex-1 ${inJourney ? 'pb-4' : 'pb-28'}`}>
        <Outlet />
      </main>

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-[120] mx-auto max-w-md rounded-2xl bg-sumi px-4 py-3 text-center text-white shadow-lg">
          {toast}
        </div>
      )}

      {!inJourney && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-washi-200 dark:border-sumi-700 bg-white/95 dark:bg-sumi-800/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid max-w-xl grid-cols-5">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2.5 text-[12px] font-semibold ${isActive ? 'text-hinomaru' : 'text-sumi/70 dark:text-washi/70'}`
                }
              >
                <span className="text-xl leading-none">{n.icon}</span>
                {n.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
