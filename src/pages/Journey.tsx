import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Empty, Field, LineChip, Notice, ProvenanceBadge, ShowCard, Sheet, provenanceHelp } from '../components/ui';
import MapView from '../components/MapView';
import RouteTimeline from '../components/RouteTimeline';
import { useStored } from '../lib/storage';
import type { JourneyOption, JourneyStep } from '../lib/types';
import { speak, stopSpeaking, vibrate, canSpeak } from '../lib/speech';
import { useSettings } from '../lib/settings';
import { useLocation } from '../lib/geo';
import { ETIQUETTE, MONEY_GUIDES } from '../data/guides';

const KIND_ICON: Record<string, string> = {
  walk: '🚶',
  enter_station: '🚉',
  ticket: '🎫',
  find_platform: '🪧',
  board: '🚆',
  ride: '🛤️',
  transfer: '🔁',
  exit_station: '🚪',
  arrive: '🏁',
  taxi: '🚕',
  bus: '🚌',
  info: 'ℹ️',
};

function stepSpeech(s: JourneyStep) {
  return s.speak ?? `${s.title}. ${s.detail}`;
}

export default function Journey() {
  const nav = useNavigate();
  const { settings, update } = useSettings();
  const [journey, setJourney, loaded] = useStored<JourneyOption | null>('activeJourney', null);
  const [idx, setIdx] = useState(() => {
    try {
      return Number(localStorage.getItem('js:journeyStep') ?? 0) || 0;
    } catch {
      return 0;
    }
  });
  const [showAll, setShowAll] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [show, setShow] = useState<null | { ja: string; en: string; sub?: string }>(null);
  const loc = useLocation();

  const steps = journey?.steps ?? [];
  const step = steps[Math.min(idx, steps.length - 1)];

  useEffect(() => {
    try {
      localStorage.setItem('js:journeyStep', String(idx));
    } catch {
      /* ignore */
    }
    if (!step) return;
    if (settings.vibrate) vibrate([60, 40, 60]);
    if (settings.speakSteps) speak(stepSpeech(step));
  }, [idx, step?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopSpeaking(), []);

  const tips = useMemo(() => {
    if (!step) return [];
    return [...MONEY_GUIDES, ...ETIQUETTE].filter((g) => g.context?.includes(step.kind)).slice(0, 2);
  }, [step]);

  if (!loaded) return null;
  if (!journey || !step)
    return (
      <div className="px-4 pt-6">
        <Empty icon="🧭" title="No journey in progress">
          Search for a destination and tap <b>Start step-by-step</b>.
        </Empty>
        <Btn className="w-full" onClick={() => nav('/go')}>
          Navigate somewhere
        </Btn>
      </div>
    );

  const last = idx >= steps.length - 1;
  const end = () => {
    setJourney(null);
    nav('/');
  };

  const mapCoord = step.coord ?? step.toStation?.coord ?? step.station?.coord ?? journey.to.coord;

  return (
    <div className="flex min-h-[calc(100dvh-64px)] flex-col px-4 pt-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <button onClick={() => nav(-1)} aria-label="Back" className="h-11 w-11 rounded-full bg-washi-100 dark:bg-sumi-700 text-xl font-bold">
          ←
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-sumi/60 dark:text-washi/60">To {journey.to.name}</p>
          <p className="truncate text-sm font-bold">{journey.label}</p>
        </div>
        <ProvenanceBadge p={journey.provenance} />
      </div>

      {journey.provenance !== 'live' && (
        <div className="mt-2">
          <Notice tone="warn">
            <b>Not live directions.</b> {provenanceHelp(journey.provenance)} Confirm platforms and times on station screens.
          </Notice>
        </div>
      )}

      {/* Progress */}
      <div className="mt-3 flex gap-1" aria-label={`Step ${idx + 1} of ${steps.length}`}>
        {steps.map((s, i) => (
          <button key={s.id} onClick={() => setIdx(i)} aria-label={`Go to step ${i + 1}`} className={`h-2 flex-1 rounded-full ${i < idx ? 'bg-hinomaru/50' : i === idx ? 'bg-hinomaru' : 'bg-washi-200 dark:bg-sumi-600'}`} />
        ))}
      </div>

      {/* Current step */}
      <section className="mt-4 flex-1" aria-live="polite">
        <p className="text-sm font-bold text-hinomaru">
          Step {idx + 1} of {steps.length}
        </p>
        <div className="mt-1 flex items-start gap-3">
          <span className="text-5xl leading-none">{KIND_ICON[step.kind] ?? '•'}</span>
          <h1 className="text-[1.7rem] font-extrabold leading-tight">{step.title}</h1>
        </div>
        <p className="mt-3 text-lg leading-relaxed">{step.detail}</p>

        {step.line && (
          <div className="mt-3">
            <LineChip name={step.line.name} color={step.line.color} symbol={step.line.symbol} />
            {step.line.ja && <span className="ml-2 font-jp text-sm opacity-70">{step.line.ja}</span>}
          </div>
        )}

        {(step.station || step.toStation) && (
          <div className="mt-3 grid grid-cols-1 gap-2">
            {[step.station, step.toStation].filter(Boolean).map((s, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-3">
                {s!.code && <span className="rounded-lg border-2 border-sumi dark:border-washi px-2 py-1 text-sm font-black">{s!.code}</span>}
                <div className="min-w-0">
                  <p className="text-xs text-sumi/50 dark:text-washi/50">{i === 0 && step.station ? 'Station' : 'Get off at'}</p>
                  <p className="font-bold">{s!.en}</p>
                </div>
                <p className="ml-auto font-jp text-2xl font-bold">{s!.ja}</p>
              </div>
            ))}
          </div>
        )}

        {step.signs && step.signs.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-bold uppercase text-sumi/50 dark:text-washi/50">Look for these signs</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {step.signs.map((s) => (
                <span key={s.ja} className="rounded-lg bg-sumi px-3 py-2 text-white dark:bg-washi dark:text-sumi">
                  <span className="block font-jp text-lg font-bold leading-tight">{s.ja}</span>
                  <span className="block text-xs opacity-80">{s.en}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {(step.platform || step.direction || step.trainType || step.departTime || step.stops || step.exit || step.icCard || step.ticket) && (
          <div className="mt-3 rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 px-3">
            <Field label="Platform" m={step.platform} />
            <Field label="Direction" m={step.direction} />
            <Field label="Train type" m={step.trainType} />
            <Field label="Departs" m={step.departTime} />
            <Field label="Arrives" m={step.arriveTime} />
            <Field label="Stops" m={step.stops} />
            <Field label="Exit" m={step.exit} />
            {step.ticket && <Field label="Ticket" m={{ value: step.ticket, verified: true }} />}
            <Field label="IC card OK?" m={step.icCard} fmt={(v) => (v ? 'Yes' : 'No')} />
          </div>
        )}

        {step.phrase && (
          <button onClick={() => setShow({ ja: step.phrase!.ja, en: step.phrase!.en, sub: step.phrase!.romaji })} className="mt-3 w-full rounded-2xl border-2 border-dashed border-hinomaru/50 p-3 text-left">
            <span className="text-xs font-bold uppercase text-hinomaru">Show staff · tap for full screen</span>
            <span className="block font-jp text-lg font-bold">{step.phrase.ja}</span>
            <span className="block text-sm opacity-70">{step.phrase.en}</span>
          </button>
        )}

        {tips.length > 0 && (
          <details className="mt-3 rounded-2xl bg-washi-100 dark:bg-sumi-700 p-3">
            <summary className="cursor-pointer font-semibold">💡 Tip: {tips[0].title}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {tips[0].body.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* Controls */}
      <div className="sticky bottom-0 -mx-4 mt-4 space-y-2 border-t border-washi-200 dark:border-sumi-700 bg-washi/95 dark:bg-sumi/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur">
        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <Btn variant="secondary" disabled={idx === 0} onClick={() => setIdx((i) => Math.max(0, i - 1))}>
            ◀ Previous
          </Btn>
          {last ? (
            <Btn onClick={end}>🏁 Finish journey</Btn>
          ) : (
            <Btn onClick={() => setIdx((i) => Math.min(steps.length - 1, i + 1))}>Next step ▶</Btn>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          <SmallBtn icon="🔁" label="Repeat" onClick={() => (canSpeak ? speak(stepSpeech(step)) : alertNoSpeech())} />
          <SmallBtn icon="🗺️" label="Map" onClick={() => setShowMap(true)} />
          <SmallBtn icon="📋" label="All steps" onClick={() => setShowAll(true)} />
          <SmallBtn icon="🆘" label="I need help" onClick={() => nav('/help')} danger />
        </div>
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.speakSteps} onChange={(e) => update({ speakSteps: e.target.checked })} className="h-5 w-5 accent-hinomaru" />
            Speak each step
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.vibrate} onChange={(e) => update({ vibrate: e.target.checked })} className="h-5 w-5 accent-hinomaru" />
            Vibrate
          </label>
          <button onClick={end} className="font-semibold text-hinomaru">
            End
          </button>
        </div>
      </div>

      <Sheet open={showAll} onClose={() => setShowAll(false)} title="Entire journey">
        <p className="mb-2 text-sm text-sumi/60 dark:text-washi/60">{journey.sourceNote}</p>
        {journey.mode === 'transit' && (
          <div className="mb-4">
            <RouteTimeline option={journey} />
            <p className="mt-3 text-xs font-bold uppercase opacity-50">Every step</p>
          </div>
        )}
        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                onClick={() => {
                  setIdx(i);
                  setShowAll(false);
                }}
                className={`flex w-full gap-3 rounded-xl p-3 text-left ${i === idx ? 'bg-hinomaru-light dark:bg-sumi-700 ring-2 ring-hinomaru' : 'bg-white dark:bg-sumi-800'}`}
              >
                <span className="text-2xl">{KIND_ICON[s.kind]}</span>
                <span>
                  <span className="block text-xs font-bold text-hinomaru">Step {i + 1}</span>
                  <span className="block font-bold">{s.title}</span>
                  <span className="block text-sm opacity-70">{s.detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Sheet>

      <Sheet open={showMap} onClose={() => setShowMap(false)} title="Show me on the map">
        {mapCoord ? (
          <>
            <MapView
              height={360}
              me={loc.state.status === 'ok' ? loc.state.coord : undefined}
              markers={[
                ...(journey.from.coord ? [{ id: 'from', coord: journey.from.coord, label: journey.from.name, color: '#1A1A1A', short: 'A' }] : []),
                ...(mapCoord !== journey.to.coord && mapCoord !== journey.from.coord ? [{ id: 'step', coord: mapCoord, label: step.title, color: '#2563eb', short: String(idx + 1) }] : []),
                ...(journey.to.coord ? [{ id: 'to', coord: journey.to.coord, label: journey.to.name, short: 'B' }] : []),
              ]}
              path={journey.path ?? (journey.from.coord && journey.to.coord ? [journey.from.coord, journey.to.coord] : undefined)}
              dashed={!journey.path}
            />
            <p className="mt-2 text-xs text-sumi/60 dark:text-washi/60">
              {journey.path
                ? journey.mode === 'transit'
                  ? 'Red line joins the stations on your route (not the exact track).'
                  : 'Red line is the street route.'
                : 'Dashed line is a straight line between start and end, not the actual street route.'}
            </p>
            <div className="mt-3">
              <Btn variant="secondary" className="w-full" onClick={() => loc.request()}>
                📍 Where am I?
              </Btn>
            </div>
          </>
        ) : (
          <p>No map location for this step.</p>
        )}
      </Sheet>

      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}

function alertNoSpeech() {
  window.dispatchEvent(new CustomEvent('js:toast', { detail: 'Spoken instructions are not supported on this browser.' }));
}

function SmallBtn({ icon, label, onClick, danger }: { icon: string; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl text-xs font-bold ${danger ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
      <span className="text-xl">{icon}</span>
      {label}
    </button>
  );
}
