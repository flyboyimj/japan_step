// Home screen: top-rated attractions and restaurants around the traveller,
// loaded automatically (cached 30 min per ~200 m area to keep API costs down).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { haversineM, fmtDistance, walkMinutes } from '../lib/geo';
import { rankPlaces } from '../lib/rank';
import type { LatLng, Place } from '../lib/types';

type Lists = { attraction: Place[]; restaurant: Place[] };
const TTL = 30 * 60 * 1000;

async function load(center: LatLng): Promise<Lists> {
  const key = `js:top:${center.lat.toFixed(3)},${center.lng.toFixed(3)}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (c && Date.now() - c.at < TTL) return c.lists;
  } catch {
    /* ignore */
  }
  const pick = (ps: Place[]) =>
    rankPlaces(
      ps.map((p) => ({ ...p, distanceM: Math.round(haversineM(center, p.coord)) })),
      'top',
    ).slice(0, 8);
  const [a, r] = await Promise.all([api.places('attraction', center), api.places('restaurant', center, undefined, 'popular')]);
  const lists = { attraction: pick(a.places), restaurant: pick(r.places) };
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), lists }));
  } catch {
    /* ignore */
  }
  return lists;
}

export default function TopNearby({ center, label, seeAll }: { center: LatLng; label: string; seeAll?: boolean }) {
  const [lists, setLists] = useState<Lists | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setErr(null);
    load(center)
      .then((l) => alive && setLists(l))
      .catch((e) => alive && setErr((e as Error).message));
    return () => {
      alive = false;
    };
  }, [center.lat.toFixed(3), center.lng.toFixed(3)]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <p className="text-sm opacity-60">Couldn't load top places nearby ({err}).</p>;
  return (
    <>
      <Row title="🏯 Top attractions" sub={`near ${label}`} cat="attraction" places={lists?.attraction} center={seeAll ? { coord: center, name: label } : undefined} />
      <Row title="🍽️ Top restaurants" sub={`near ${label}`} cat="restaurant" places={lists?.restaurant} center={seeAll ? { coord: center, name: label } : undefined} />
    </>
  );
}

function Row({ title, sub, cat, places, center }: { title: string; sub: string; cat: string; places?: Place[]; center?: { coord: LatLng; name: string } }) {
  const nav = useNavigate();
  return (
    <section>
      <div className="mb-2 flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold leading-tight">{title}</h2>
          <p className="text-xs opacity-60">{sub} · ranked by rating and reviews</p>
        </div>
        {center && (
          <button
            onClick={() => {
              try {
                sessionStorage.setItem('js:nearbyStart', JSON.stringify(center)); // Nearby lists around the destination
              } catch {
                /* ignore */
              }
              nav(`/nearby/${cat}`);
            }}
            className="text-sm font-semibold text-hinomaru"
          >
            See all
          </button>
        )}
      </div>
      <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
        {!places &&
          [0, 1, 2].map((i) => <div key={i} className="h-[132px] w-[220px] shrink-0 animate-pulse rounded-2xl bg-washi-100 dark:bg-sumi-700" />)}
        {places?.length === 0 && <p className="text-sm opacity-60">Nothing found nearby.</p>}
        {places?.map((p, i) => (
          <button
            key={p.id}
            onClick={() => nav(`/go?${new URLSearchParams({ lat: p.coord.lat.toFixed(6), lng: p.coord.lng.toFixed(6), name: p.name, ...(p.nameJa ? { ja: p.nameJa } : {}), ...(p.address ? { addr: p.address } : {}) })}`)}
            className="flex w-[220px] shrink-0 snap-start flex-col rounded-2xl border border-washi-200 bg-white p-3 text-left active:scale-95 dark:border-sumi-600 dark:bg-sumi-800"
          >
            <span className="text-xs font-black text-hinomaru">#{i + 1}</span>
            <span className="line-clamp-2 font-bold leading-tight">{p.name}</span>
            {p.nameJa && <span className="truncate font-jp text-xs opacity-60">{p.nameJa}</span>}
            <span className="mt-auto pt-1 text-sm">
              {p.rating != null && (
                <>
                  ★ {p.rating} <span className="opacity-60">({(p.ratingCount ?? 0).toLocaleString()})</span>
                </>
              )}
            </span>
            <span className="text-xs opacity-70">
              🚶 {fmtDistance(p.distanceM)}
              {p.distanceM != null && p.distanceM < 3000 ? ` · ${walkMinutes(p.distanceM * 1.25)} min` : ''}
              {p.openNow != null && <span className={p.openNow ? ' text-emerald-700 dark:text-emerald-400' : ' text-red-700 dark:text-red-400'}>{p.openNow ? ' · Open' : ' · Closed'}</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
