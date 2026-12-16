// Leg-by-leg view of a train route: walk → board (time, platform, direction,
// best car) → ride → get off (time, station, platform) → exit → walk, with
// turn-by-turn walking directions loaded on demand.
import { useEffect, useState } from 'react';
import type { JourneyOption, JourneyStep, LatLng, StationRef } from '../lib/types';
import { api } from '../lib/api';

type Leg =
  | { kind: 'walk'; minutes?: number; distanceM?: number; to: string; exit?: string; exitJa?: string; from?: LatLng; toCoord?: LatLng }
  | {
      kind: 'ride';
      line: NonNullable<JourneyStep['line']>;
      board?: StationRef;
      alight?: StationRef;
      depart?: string | null;
      arrive?: string | null;
      platform?: string | null;
      platformSure?: boolean;
      arrivePlatform?: string | null;
      direction?: string | null;
      car?: string;
      minutes?: number;
      stops?: number | null;
      transfer: boolean;
    };

export function buildLegs(o: JourneyOption): Leg[] {
  const legs: Leg[] = [];
  const s = o.steps;
  let lastCoord: LatLng | undefined = o.from.coord;
  let transferNext = false;
  for (let i = 0; i < s.length; i++) {
    const st = s[i];
    if (st.kind === 'walk') {
      const target = st.coord ?? s.slice(i + 1).find((x) => x.station?.coord)?.station?.coord ?? o.to.coord;
      legs.push({ kind: 'walk', minutes: st.durationMin, distanceM: st.distanceM, to: st.title.replace(/^Walk to /, ''), exit: st.exit?.value ?? undefined, exitJa: st.exitJa, from: lastCoord, toCoord: target });
      if (target) lastCoord = target;
    } else if (st.kind === 'transfer') {
      transferNext = true;
    } else if ((st.kind === 'board' || st.kind === 'bus') && st.line) {
      const ride = s[i + 1]?.kind === 'ride' ? s[i + 1] : undefined;
      const car = st.detail.match(/Best car for exiting: (.+?)\.?$/)?.[1];
      legs.push({
        kind: 'ride',
        line: st.line,
        board: st.station,
        alight: ride?.toStation,
        depart: st.departTime?.value,
        arrive: ride?.arriveTime?.value,
        platform: st.platform?.value,
        platformSure: st.platform?.verified,
        arrivePlatform: ride?.platform?.value,
        direction: st.direction?.value,
        car,
        minutes: ride?.durationMin,
        stops: ride?.stops?.value,
        transfer: transferNext,
      });
      transferNext = false;
      if (ride?.toStation?.coord) lastCoord = ride.toStation.coord;
      if (ride) i++;
    }
  }
  return legs;
}

const stName = (s?: StationRef) => (s ? `${s.en}${s.code ? ` (${s.code})` : ''}` : 'your stop');

export default function RouteTimeline({ option }: { option: JourneyOption }) {
  const built = buildLegs(option);
  // Platforms missing from the route are looked up in the background (usual platform, an estimate).
  const [found, setFound] = useState<Record<number, string | null>>({});
  const [looking, setLooking] = useState(false);
  useEffect(() => {
    const need = built.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === 'ride' && !l.platform && l.board) as { l: Extract<Leg, { kind: 'ride' }>; i: number }[];
    if (!need.length) return;
    let alive = true;
    setLooking(true);
    api
      .platforms(need.map(({ l }) => ({ station: l.board!.ja ?? l.board!.en, line: l.line.name, towards: l.direction ?? '' })))
      .then((r) => alive && setFound(Object.fromEntries(need.map(({ i }, k) => [i, r.platforms[k] ?? null]))))
      .catch(() => {})
      .finally(() => alive && setLooking(false));
    return () => {
      alive = false;
    };
  }, [option.id, option.fetchedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const legs = built.map((l, i) => (l.kind === 'ride' && !l.platform && found[i] ? { ...l, platform: found[i], platformSure: false } : l));
  if (!legs.some((l) => l.kind === 'ride')) return null;
  return (
    <ol className="mt-3 space-y-0">
      {legs.map((l, i) =>
        l.kind === 'walk' ? (
          <WalkLeg key={i} leg={l} last={i === legs.length - 1} />
        ) : (
          <li key={i} className="relative flex gap-3 pb-3">
            <div className="flex w-5 flex-col items-center">
              <span className="mt-1 h-4 w-4 rounded-full border-4 bg-white" style={{ borderColor: l.line.color }} />
              <span className="w-1.5 flex-1 rounded" style={{ background: l.line.color }} />
              <span className="mb-1 h-4 w-4 rounded-full border-4 bg-white" style={{ borderColor: l.line.color }} />
            </div>
            <div className="min-w-0 flex-1">
              {l.transfer && <p className="text-xs font-bold uppercase text-hinomaru">Transfer</p>}
              <p className="font-bold">
                {l.depart && <span className="mr-1 tabular-nums">{l.depart}</span>}
                Board at {stName(l.board)}
              </p>
              {l.board?.ja && l.board.ja !== l.board.en && <p className="font-jp text-xs opacity-60">{l.board.ja}</p>}
              <div className="my-1.5 rounded-xl bg-washi-100 dark:bg-sumi-700 px-3 py-2 text-sm">
                <p className="font-semibold">
                  🚆 {l.line.name}
                  {l.direction ? ` heading towards ${l.direction}` : ''}
                </p>
                <p className="mt-0.5">
                  {l.platform ? (
                    <>
                      <span className="rounded-md bg-sumi px-1.5 py-0.5 text-xs font-black text-white dark:bg-washi dark:text-sumi">Platform {l.platform}</span>
                      {!l.platformSure && <span className="ml-1.5 text-xs opacity-70">usually · confirm on the boards</span>}
                    </>
                  ) : (
                    <span className="text-xs opacity-70">{looking ? 'Looking up the platform…' : 'Platform: check the departure boards'}</span>
                  )}
                </p>
                <p className="opacity-80">{[l.minutes != null ? `${l.minutes} min ride` : null, l.stops != null ? `${l.stops} stops` : null].filter(Boolean).join(' · ')}</p>
                {l.car && <p className="opacity-80">Best car for exiting: {l.car}</p>}
              </div>
              <p className="font-bold">
                {l.arrive && <span className="mr-1 tabular-nums">{l.arrive}</span>}
                Get off at {stName(l.alight)}
              </p>
              {l.alight?.ja && l.alight.ja !== l.alight.en && <p className="font-jp text-xs opacity-60">{l.alight.ja}</p>}
              {l.arrivePlatform && <p className="text-xs opacity-70">Arrives at platform {l.arrivePlatform}</p>}
            </div>
          </li>
        ),
      )}
      <li className="flex gap-3">
        <div className="flex w-5 justify-center">
          <span className="text-lg">🏁</span>
        </div>
        <p className="font-bold">Arrive at {option.to.name}</p>
      </li>
    </ol>
  );
}

function WalkLeg({ leg, last }: { leg: Extract<Leg, { kind: 'walk' }>; last: boolean }) {
  const [open, setOpen] = useState(false);
  const [dirs, setDirs] = useState<{ text: string; distanceM: number }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const canRoute = !!(leg.from && leg.toCoord) && (leg.distanceM ?? 1) > 0;
  const load = async () => {
    setOpen((v) => !v);
    if (dirs || !leg.from || !leg.toCoord) return;
    try {
      const r = await api.walkDrive(leg.from, leg.toCoord, 'WALK');
      setDirs(r.steps);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <li className="flex gap-3 pb-3">
      <div className="flex w-5 flex-col items-center">
        <span className="text-base">🚶</span>
        {!last && <span className="w-0 flex-1 border-l-2 border-dotted border-sumi/40 dark:border-washi/40" />}
      </div>
      <div className="min-w-0 flex-1 text-sm">
        {leg.exit && (
          <p className="font-bold">
            Leave by {leg.exit}
            {leg.exitJa && leg.exitJa !== leg.exit && <span className="ml-1 font-jp font-normal opacity-60">{leg.exitJa}</span>}
          </p>
        )}
        <p>
          Walk to {leg.to}
          {leg.minutes != null ? ` · ${leg.minutes} min` : ''}
          {leg.distanceM ? ` · ${leg.distanceM} m` : ''}
        </p>
        {canRoute && (
          <button onClick={load} className="mt-1 text-sm font-semibold text-hinomaru underline">
            {open ? 'Hide walking directions' : 'Walking directions'}
          </button>
        )}
        {open && (
          <div className="mt-1 rounded-xl bg-washi-100 dark:bg-sumi-700 px-3 py-2">
            {err && <p className="text-amber-700">Couldn't load directions ({err}).</p>}
            {!err && !dirs && <p className="opacity-60">Loading…</p>}
            {dirs && (
              <ol className="list-decimal space-y-0.5 pl-4">
                {dirs.map((d, k) => (
                  <li key={k}>
                    {d.text.replace(/\n/g, '. ')}
                    {d.distanceM ? <span className="opacity-60"> ({d.distanceM} m)</span> : null}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
