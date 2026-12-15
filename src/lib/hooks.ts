import { useEffect, useState } from 'react';
import { api, getStatus, onStatus, type ApiStatus } from './api';
import { useStored } from './storage';
import { useSettings } from './settings';

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function useApiStatus() {
  const [s, setS] = useState<ApiStatus | null>(null);
  const online = useOnline();
  useEffect(() => {
    let alive = true;
    const off = onStatus((x) => alive && setS(x));
    getStatus(true).then((x) => alive && setS(x));
    // If the server didn't answer (asleep, or a blip), keep trying while the phone is online.
    const timer = setInterval(() => {
      if (navigator.onLine) getStatus().then((x) => alive && setS(x));
    }, 15000);
    return () => {
      alive = false;
      off();
      clearInterval(timer);
    };
  }, [online]);
  return s;
}

export interface FxState {
  rate: number; // JPY per 1 USD
  date: string;
  source: string;
  stale: boolean;
}

/** USD/JPY rate: server → public ECB feed (Frankfurter) → last saved → manual fallback. */
export function useFx(): FxState {
  const { settings } = useSettings();
  const [saved, setSaved] = useStored<FxState | null>('fx', null);
  const [state, setState] = useState<FxState>(
    saved ?? { rate: settings.usdRateFallback, date: '', source: 'Manual fallback rate (Settings)', stale: true },
  );
  useEffect(() => {
    if (saved) setState({ ...saved, stale: true });
  }, [saved]);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await api.fx();
        const next = { rate: r.rate, date: r.date, source: r.source, stale: false };
        if (alive) {
          setState(next);
          setSaved(next);
        }
        return;
      } catch {
        /* try direct */
      }
      try {
        const res = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=JPY');
        const j = await res.json();
        if (j?.rates?.JPY && alive) {
          const next = { rate: j.rates.JPY, date: j.date, source: 'European Central Bank reference rate (via Frankfurter)', stale: false };
          setState(next);
          setSaved(next);
        }
      } catch {
        /* keep saved/fallback */
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}
