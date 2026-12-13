import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Btn, Card, Notice, PageHeader, ShowCard } from '../components/ui';
import { AIRPORTS } from '../data/airports';
import { speak } from '../lib/speech';

export default function Airport() {
  const { code } = useParams();
  const nav = useNavigate();
  const [show, setShow] = useState<null | { ja: string; en: string; sub: string }>(null);
  const ap = AIRPORTS.find((a) => a.code === code);

  if (!ap)
    return (
      <div>
        <PageHeader title="Airport Transportation" subtitle="Arrivals, tickets, trains and buses" />
        <div className="space-y-3 px-4">
          {AIRPORTS.map((a) => (
            <Card key={a.code} onClick={() => nav(`/airport/${a.code}`)}>
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-sumi px-3 py-2 text-lg font-black text-white dark:bg-washi dark:text-sumi">{a.code}</span>
                <div>
                  <p className="text-lg font-bold">{a.name}</p>
                  <p className="text-sm opacity-70">
                    <span className="font-jp">{a.ja}</span> · {a.city}
                  </p>
                </div>
              </div>
            </Card>
          ))}
          <Notice tone="info">Reference guides reviewed December 2026. Counters and timetables change — confirm on airport signs and the official websites linked in each guide.</Notice>
        </div>
      </div>
    );

  return (
    <div>
      <PageHeader title={`${ap.code} · ${ap.name}`} subtitle={ap.city} />
      <div className="space-y-3 px-4">
        <Notice tone="warn">
          Reference information, not live. Check the <a className="font-bold underline" href={ap.officialUrl} target="_blank" rel="noreferrer">official airport site ↗</a> for current services.
        </Notice>
        <Card>
          <p className="text-xs font-bold uppercase opacity-60">Terminals</p>
          <p>{ap.terminals}</p>
        </Card>

        <div>
          <p className="mb-2 text-lg font-bold">Getting into the city</p>
          <div className="space-y-2">
            {ap.toCity.map((o) => (
              <Card key={o.name}>
                <p className="font-bold">{o.name}</p>
                <p className="text-sm opacity-70">{o.detail}</p>
                <div className="mt-1 flex flex-wrap gap-3 text-sm">
                  <span>⏱ ~{o.approxMin} min</span>
                  <span>💴 {o.approxYen} yen</span>
                  <span>🧳 {'●'.repeat(o.luggage)}{'○'.repeat(5 - o.luggage)}</span>
                </div>
              </Card>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Btn onClick={() => nav('/take-me-home')}>🏨 To my hotel</Btn>
            <Btn variant="secondary" onClick={() => nav('/trains')}>
              🚆 Test journeys
            </Btn>
          </div>
        </div>

        {ap.sections.map((s, i) => (
          <details key={s.id} open={i === 0} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4">
            <summary className="cursor-pointer text-lg font-bold">
              {s.icon} {s.title}
            </summary>
            <ol className="mt-2 list-decimal space-y-2 pl-5">
              {s.steps.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
            {s.phrase && (
              <div className="mt-3 flex gap-2">
                <button onClick={() => setShow({ ...s.phrase!, sub: s.phrase!.romaji })} className="flex-1 rounded-xl border-2 border-dashed border-hinomaru/50 p-2 text-left">
                  <span className="block font-jp font-bold">{s.phrase.ja}</span>
                  <span className="block text-xs opacity-70">{s.phrase.en}</span>
                </button>
                <button aria-label="Play" onClick={() => speak(s.phrase!.ja, 'ja-JP')} className="rounded-xl bg-washi-100 dark:bg-sumi-700 px-4 text-xl">
                  🔊
                </button>
              </div>
            )}
          </details>
        ))}
      </div>
      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}
