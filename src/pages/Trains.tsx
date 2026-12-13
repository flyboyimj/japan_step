import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Card, LineChip, Notice, PageHeader, inputCls } from '../components/ui';
import { DEMO_TRIPS } from '../data/journeys';
import { LINES, STATIONS } from '../data/stations';
import { MONEY_GUIDES } from '../data/guides';
import { useApiStatus } from '../lib/hooks';

export default function Trains() {
  const nav = useNavigate();
  const status = useApiStatus();
  const [from, setFrom] = useState('Shinjuku');
  const [to, setTo] = useState('Akihabara');
  return (
    <div>
      <PageHeader title="Trains & Subway" subtitle="Plan a ride between stations" />
      <div className="space-y-4 px-4">
        <Card>
          <p className="mb-2 font-bold">Station to station</p>
          <div className="space-y-2">
            <select aria-label="From station" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>
              {STATIONS.map((s) => (
                <option key={s.en} value={s.en}>
                  From: {s.en} {s.ja} {s.code ?? ''}
                </option>
              ))}
            </select>
            <select aria-label="To station" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
              {STATIONS.map((s) => (
                <option key={s.en} value={s.en}>
                  To: {s.en} {s.ja} {s.code ?? ''}
                </option>
              ))}
            </select>
            <Btn className="w-full" disabled={from === to} onClick={() => nav(`/go?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)}>
              Find routes
            </Btn>
          </div>
        </Card>

        <div>
          <p className="mb-2 font-bold">Test journeys</p>
          {!status?.transit && (
            <Notice tone="warn">Live transit isn't connected, so these use JapanStep's researched reference routes — clearly marked, with unverified platforms and times.</Notice>
          )}
          <div className="mt-2 grid gap-2">
            {DEMO_TRIPS.map((t) => (
              <Card key={t.label} onClick={() => nav(`/go?from=${encodeURIComponent(t.from)}&to=${encodeURIComponent(t.to)}`)}>
                <p className="font-bold">🚆 {t.label}</p>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 font-bold">Line colours & symbols</p>
          <div className="flex flex-wrap gap-2">
            {Object.values(LINES).map((l) => (
              <LineChip key={l.name} name={l.name} color={l.color} symbol={l.symbol} />
            ))}
          </div>
          <p className="mt-2 text-xs opacity-60">Follow the colour + letter (e.g. green "JY") on signs — it's easier than reading station names.</p>
        </div>

        <div className="space-y-2">
          <p className="font-bold">How trains work</p>
          {MONEY_GUIDES.filter((g) => ['ic', 'tickets', 'traintypes', 'shinkansen'].includes(g.id)).map((g) => (
            <details key={g.id} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-3">
              <summary className="cursor-pointer font-semibold">
                {g.icon} {g.title}
              </summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {g.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
