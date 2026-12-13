import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Notice, PageHeader, ShowCard } from '../components/ui';
import { EMERGENCY } from '../data/guides';
import { useStored } from '../lib/storage';
import type { Accommodation } from '../lib/types';
import { useLocation } from '../lib/geo';

export default function Emergency() {
  const nav = useNavigate();
  const [show, setShow] = useState<null | { ja: string; en: string; sub?: string }>(null);
  const [hotels] = useStored<Accommodation[]>('hotels', []);
  const { state, request } = useLocation();
  const hotel = hotels.find((h) => h.isPrimary) ?? hotels[0];

  const whereAmI = () => {
    if (state.status !== 'ok') return request();
    const c = state.coord;
    setShow({ ja: `私の現在地：緯度 ${c.lat.toFixed(5)}、経度 ${c.lng.toFixed(5)}`, en: `My location: ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`, sub: hotel?.addressJa ? `宿泊先：${hotel.addressJa}` : undefined });
  };

  return (
    <div>
      <PageHeader title="Emergency" subtitle="Works offline" />
      <div className="space-y-3 px-4">
        <div className="grid grid-cols-2 gap-2">
          <a href="tel:110" className="flex min-h-[110px] flex-col items-center justify-center rounded-2xl bg-sumi text-white dark:bg-washi dark:text-sumi">
            <span className="text-4xl font-black">110</span>
            <span className="font-bold">Police 警察</span>
          </a>
          <a href="tel:119" className="flex min-h-[110px] flex-col items-center justify-center rounded-2xl bg-hinomaru text-white">
            <span className="text-4xl font-black">119</span>
            <span className="font-bold">Ambulance / Fire</span>
          </a>
        </div>
        <Notice tone="info">Calls connect to Japanese operators. Say "English please" (Eigo de onegai shimasu) — interpreters are available in many areas. Then show the message below.</Notice>

        <div>
          <p className="mb-2 font-bold">Show a message in Japanese</p>
          <div className="grid gap-2">
            {EMERGENCY.messages.map((m) => (
              <button key={m.en} onClick={() => setShow({ ja: m.ja, en: m.en })} className="rounded-2xl border-2 border-hinomaru/40 bg-white dark:bg-sumi-800 p-3 text-left">
                <span className="block font-jp text-lg font-bold">{m.ja}</span>
                <span className="block text-sm opacity-70">{m.en}</span>
              </button>
            ))}
            <button onClick={whereAmI} className="rounded-2xl bg-sumi p-3 text-left text-white dark:bg-washi dark:text-sumi">
              <span className="block font-bold">📍 Show my location in Japanese</span>
              <span className="block text-sm opacity-80">{state.status === 'denied' ? 'Location permission is off' : 'For police / ambulance'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Card onClick={() => nav('/nearby/hospital')}>🏥 Nearby hospitals</Card>
          <Card onClick={() => nav('/nearby/police')}>👮 Nearby police</Card>
          <Card onClick={() => nav('/nearby/pharmacy')}>💊 Pharmacies</Card>
          <Card onClick={() => nav('/translate?tab=phrases')}>💬 Medical phrases</Card>
        </div>

        <div>
          <p className="mb-2 font-bold">Helplines</p>
          {EMERGENCY.numbers.slice(2).map((n) => (
            <a key={n.number} href={`tel:${n.number.replace(/-/g, '')}`} className="mb-2 block rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-3">
              <span className="block font-bold">☎ {n.label}</span>
              <span className="block text-lg font-semibold text-hinomaru">{n.number}</span>
              <span className="block text-xs opacity-60">{n.note}</span>
            </a>
          ))}
        </div>

        <div>
          <p className="mb-2 font-bold">Embassies (Tokyo)</p>
          {EMERGENCY.embassies.map((e) => (
            <div key={e.country} className="mb-2 rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-3">
              <p className="font-bold">{e.country}</p>
              <a href={`tel:${e.phone.replace(/-/g, '')}`} className="font-semibold text-hinomaru">
                ☎ {e.phone}
              </a>
              <p className="text-sm opacity-70">{e.address}</p>
              <div className="mt-1 flex gap-3 text-sm">
                <button className="font-semibold underline" onClick={() => setShow({ ja: e.addressJa, en: `${e.country} Embassy — ${e.address}` })}>
                  Taxi card
                </button>
                <a className="font-semibold underline" href={e.url} target="_blank" rel="noreferrer">
                  Website ↗
                </a>
              </div>
            </div>
          ))}
          <p className="text-xs opacity-60">Other countries: search "[your country] embassy Tokyo". Numbers reviewed December 2026 — verify on the embassy website.</p>
        </div>

        {EMERGENCY.guides.map((g) => (
          <details key={g.id} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4">
            <summary className="cursor-pointer text-lg font-bold">
              {g.icon} {g.title}
            </summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              {g.body.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ol>
          </details>
        ))}
      </div>
      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}
