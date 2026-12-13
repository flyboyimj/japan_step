import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Card, Notice, PageHeader, Sheet, inputCls, yen } from '../components/ui';
import { useStored, uid } from '../lib/storage';
import type { Accommodation, LatLng, Trip as TripT, TripDay, TripItem } from '../lib/types';
import { LANDMARKS } from '../data/stations';
import { haversineM } from '../lib/geo';
import { Expenses } from './Money';

const EMPTY: TripT = { name: 'My Japan trip', flights: [], days: [], shoppingList: [], savedDestinations: [], notes: '', interests: [] };
const INTERESTS = ['temples & shrines', 'food', 'shopping', 'nightlife', 'nature & parks', 'anime & games', 'history', 'markets'];
const INTEREST_CAT: Record<string, string[]> = {
  'temples & shrines': ['temple', 'shrine'],
  'nature & parks': ['park'],
  food: ['market', 'nightlife'],
  markets: ['market'],
  nightlife: ['nightlife'],
  history: ['attraction', 'temple', 'shrine'],
  shopping: ['market', 'attraction'],
  'anime & games': ['attraction'],
};

/** Order stops with a nearest-neighbour walk so the day doesn't zig-zag. */
export function orderGeographically<T extends { coord?: LatLng }>(items: T[], start?: LatLng): T[] {
  const left = items.filter((i) => i.coord);
  const out: T[] = [];
  let cur = start ?? left[0]?.coord;
  while (left.length && cur) {
    let bi = 0;
    let bd = Infinity;
    left.forEach((it, i) => {
      const d = haversineM(cur!, it.coord!);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    const [n] = left.splice(bi, 1);
    out.push(n);
    cur = n.coord;
  }
  return [...out, ...items.filter((i) => !i.coord)];
}

export default function Trip() {
  const nav = useNavigate();
  const [trip, setTrip] = useStored<TripT | null>('trip', null);
  const [hotels] = useStored<Accommodation[]>('hotels', []);
  const t = { ...EMPTY, ...(trip ?? {}) };
  const set = (p: Partial<TripT>) => setTrip({ ...t, ...p });
  const [gen, setGen] = useState(false);
  const [addTo, setAddTo] = useState<TripDay | null>(null);

  const setDay = (d: TripDay) => set({ days: t.days.map((x) => (x.id === d.id ? d : x)) });

  return (
    <div>
      <PageHeader title="My Trip" subtitle="Saved on this device · works offline" back={false} />
      <div className="space-y-3 px-4">
        <Card>
          <input className="w-full bg-transparent text-xl font-bold outline-none" value={t.name} onChange={(e) => set({ name: e.target.value })} aria-label="Trip name" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="text-sm font-semibold">
              Start
              <input type="date" className={inputCls} value={t.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value })} />
            </label>
            <label className="text-sm font-semibold">
              End
              <input type="date" className={inputCls} value={t.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value })} />
            </label>
          </div>
          <label className="mt-2 block text-sm font-semibold">
            Travel budget (¥)
            <input inputMode="numeric" className={inputCls} value={t.budgetJpy ?? ''} onChange={(e) => set({ budgetJpy: Number(e.target.value.replace(/\D/g, '')) || undefined })} placeholder="e.g. 300000" />
          </label>
        </Card>

        <Section title="✈️ Flights">
          {t.flights.map((f) => (
            <div key={f.id} className="grid grid-cols-[1fr_auto] items-center gap-2 py-1">
              <input className={inputCls} value={`${f.label}`} onChange={(e) => set({ flights: t.flights.map((x) => (x.id === f.id ? { ...x, label: e.target.value } : x)) })} />
              <button aria-label="Remove flight" onClick={() => set({ flights: t.flights.filter((x) => x.id !== f.id) })} className="h-11 w-11 rounded-full bg-washi-100 dark:bg-sumi-700">
                ✕
              </button>
            </div>
          ))}
          <Btn variant="secondary" className="w-full" onClick={() => set({ flights: [...t.flights, { id: uid(), label: 'Arrival: flight no., date, time, airport/terminal' }] })}>
            + Add flight
          </Btn>
        </Section>

        <Section title="🏨 Accommodation">
          {hotels.length ? hotels.map((h) => <p key={h.id}>• {h.name} {h.checkIn && `(${h.checkIn} → ${h.checkOut ?? ''})`}</p>) : <p className="text-sm opacity-60">None saved yet.</p>}
          <Btn variant="secondary" className="mt-2 w-full" onClick={() => nav('/hotels')}>
            Manage accommodations
          </Btn>
        </Section>

        <Section title="🗓️ Daily itineraries" open>
          <Btn className="w-full" onClick={() => setGen(true)}>
            ✨ Generate a day plan
          </Btn>
          {t.days.map((d) => (
            <div key={d.id} className="mt-3 rounded-xl border border-washi-200 dark:border-sumi-600 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" className="rounded-lg bg-washi-100 dark:bg-sumi-700 px-2 py-1" value={d.date} onChange={(e) => setDay({ ...d, date: e.target.value })} />
                <span className="font-bold">{d.city}</span>
                <div className="flex-1" />
                <button className="whitespace-nowrap text-sm text-hinomaru" onClick={() => setDay({ ...d, items: orderGeographically(d.items) })}>
                  ↻ Group by area
                </button>
                <button aria-label="Delete day" className="text-sm" onClick={() => set({ days: t.days.filter((x) => x.id !== d.id) })}>
                  🗑
                </button>
              </div>
              <ol className="mt-2 space-y-1">
                {d.items.map((it, i) => (
                  <li key={it.id} className="flex items-center gap-2">
                    <input type="checkbox" checked={!!it.done} onChange={(e) => setDay({ ...d, items: d.items.map((x) => (x.id === it.id ? { ...x, done: e.target.checked } : x)) })} className="h-5 w-5 accent-hinomaru" />
                    <span className={`flex-1 ${it.done ? 'line-through opacity-50' : ''}`}>
                      {i + 1}. {it.time && <b>{it.time} </b>}
                      {it.title}
                      {it.area && <span className="text-xs opacity-60"> · {it.area}</span>}
                    </span>
                    <button onClick={() => nav(`/go?q=${encodeURIComponent(it.coord ? `${it.coord.lat},${it.coord.lng}` : it.title)}`)} className="rounded-full bg-hinomaru px-2.5 py-1 text-xs font-bold text-white">
                      Go
                    </button>
                    <button aria-label="Remove" onClick={() => setDay({ ...d, items: d.items.filter((x) => x.id !== it.id) })} className="text-xs">
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
              <button className="mt-2 text-sm font-semibold text-hinomaru" onClick={() => setAddTo(d)}>
                + Add stop / reservation
              </button>
            </div>
          ))}
          <Btn variant="secondary" className="mt-2 w-full" onClick={() => set({ days: [...t.days, { id: uid(), date: t.startDate ?? new Date().toISOString().slice(0, 10), items: [] }] })}>
            + Add empty day
          </Btn>
        </Section>

        <Section title="📍 Saved destinations">
          {t.savedDestinations.map((s) => (
            <div key={s.id} className="flex items-center gap-2 py-1">
              <span className="flex-1">{s.name}</span>
              <button onClick={() => nav(`/go?q=${encodeURIComponent(s.name)}`)} className="rounded-full bg-hinomaru px-2.5 py-1 text-xs font-bold text-white">
                Go
              </button>
              <button aria-label="Remove" onClick={() => set({ savedDestinations: t.savedDestinations.filter((x) => x.id !== s.id) })}>
                ✕
              </button>
            </div>
          ))}
          <AddLine placeholder="Add a place you want to visit" onAdd={(v) => set({ savedDestinations: [...t.savedDestinations, { id: uid(), name: v }] })} />
        </Section>

        <Section title="🛍️ Shopping list">
          {t.shoppingList.map((s) => (
            <label key={s.id} className="flex items-center gap-2 py-1">
              <input type="checkbox" checked={s.done} onChange={(e) => set({ shoppingList: t.shoppingList.map((x) => (x.id === s.id ? { ...x, done: e.target.checked } : x)) })} className="h-5 w-5 accent-hinomaru" />
              <span className={`flex-1 ${s.done ? 'line-through opacity-50' : ''}`}>{s.text}</span>
              <button aria-label="Remove" onClick={() => set({ shoppingList: t.shoppingList.filter((x) => x.id !== s.id) })}>
                ✕
              </button>
            </label>
          ))}
          <AddLine placeholder="e.g. Matcha KitKats" onAdd={(v) => set({ shoppingList: [...t.shoppingList, { id: uid(), text: v, done: false }] })} />
        </Section>

        <Section title={`💴 Budget & expenses${t.budgetJpy ? ` · ${yen(t.budgetJpy)}` : ''}`}>
          <Expenses />
        </Section>

        <Section title="📝 Notes">
          <textarea className={inputCls} rows={4} value={t.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Transport plans, reservation codes, ideas…" />
        </Section>
      </div>

      {gen && <Generator trip={t} onClose={() => setGen(false)} onCreate={(day, interests) => { set({ days: [...t.days, day], interests }); setGen(false); }} />}
      {addTo && (
        <Sheet open onClose={() => setAddTo(null)} title="Add to day">
          <AddItem
            onAdd={(it) => {
              setDay({ ...addTo, items: [...addTo.items, it] });
              setAddTo(null);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

function Section({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4">
      <summary className="cursor-pointer text-lg font-bold">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function AddLine({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onAdd(v.trim());
        setV('');
      }}
    >
      <input className={inputCls} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      <Btn type="submit" className="shrink-0">
        Add
      </Btn>
    </form>
  );
}

function AddItem({ onAdd }: { onAdd: (it: TripItem) => void }) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [kind, setKind] = useState<TripItem['kind']>('place');
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1">
        {(['place', 'restaurant', 'transport'] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-xl py-2 text-sm font-bold capitalize ${kind === k ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {k === 'restaurant' ? 'Reservation' : k}
          </button>
        ))}
      </div>
      <input className={inputCls} placeholder="What / where" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
      <Btn className="w-full" disabled={!title.trim()} onClick={() => onAdd({ id: uid(), title: title.trim(), time: time || undefined, kind, coord: LANDMARKS.find((l) => l.name.toLowerCase() === title.trim().toLowerCase())?.coord })}>
        Add
      </Btn>
    </div>
  );
}

function Generator({ trip, onClose, onCreate }: { trip: TripT; onClose: () => void; onCreate: (d: TripDay, interests: string[]) => void }) {
  const [city, setCity] = useState('Tokyo');
  const [interests, setInterests] = useState<string[]>(trip.interests.length ? trip.interests : ['temples & shrines', 'food']);
  const [hours, setHours] = useState(8);
  const [walking, setWalking] = useState<'low' | 'medium' | 'high'>('medium');
  const [budget, setBudget] = useState<'low' | 'mid' | 'high'>('mid');
  const [date, setDate] = useState(trip.startDate ?? new Date().toISOString().slice(0, 10));

  const create = () => {
    const cats = new Set(interests.flatMap((i) => INTEREST_CAT[i] ?? []));
    let pool = LANDMARKS.filter((l) => l.city === city && (cats.size === 0 || cats.has(l.category)));
    if (pool.length < 2) pool = LANDMARKS.filter((l) => l.city === city);
    const max = Math.max(2, Math.min(pool.length, Math.round(hours / (walking === 'low' ? 3 : walking === 'medium' ? 2.2 : 1.7))));
    const ordered = orderGeographically(pool).slice(0, max);
    let clock = 9 * 60 + 30;
    const items: TripItem[] = [];
    ordered.forEach((l, i) => {
      items.push({ id: uid(), time: `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`, title: l.name, kind: 'place', coord: l.coord, area: `near ${l.nearestStation} Sta.` });
      clock += 120;
      if (i === 0 || i === 2) {
        items.push({ id: uid(), time: `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`, title: i === 0 ? `Lunch near ${l.name} (${budget === 'low' ? 'ramen/udon ¥1,000' : budget === 'mid' ? 'set lunch ¥1,500–3,000' : 'kaiseki/sushi ¥5,000+'})` : 'Café break', kind: 'restaurant', area: l.nearestStation });
        clock += 60;
      }
    });
    onCreate({ id: uid(), date, city, items }, interests);
  };

  return (
    <Sheet open onClose={onClose} title="Generate a day plan">
      <div className="space-y-3">
        <Notice tone="info">Built from JapanStep's offline landmark list and ordered by location to minimise travel. Opening hours aren't checked — the AI Concierge can refine it when connected.</Notice>
        <label className="block text-sm font-semibold">
          City
          <select className={inputCls} value={city} onChange={(e) => setCity(e.target.value)}>
            {['Tokyo', 'Kyoto', 'Osaka', 'Nara'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Date
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div>
          <p className="text-sm font-semibold">Interests</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <button key={i} onClick={() => setInterests((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${interests.includes(i) ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
                {i}
              </button>
            ))}
          </div>
        </div>
        <label className="block text-sm font-semibold">
          Time available: {hours} hours
          <input type="range" min={3} max={12} value={hours} onChange={(e) => setHours(+e.target.value)} className="w-full accent-hinomaru" />
        </label>
        <Seg label="Walking" value={walking} set={setWalking} opts={['low', 'medium', 'high']} />
        <Seg label="Budget" value={budget} set={setBudget} opts={['low', 'mid', 'high']} />
        <Btn className="w-full" onClick={create}>
          Create plan
        </Btn>
      </div>
    </Sheet>
  );
}

function Seg<T extends string>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: T[] }) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-1 grid grid-cols-3 gap-1">
        {opts.map((o) => (
          <button key={o} onClick={() => set(o)} className={`rounded-xl py-2 text-sm font-bold capitalize ${value === o ? 'bg-sumi text-white dark:bg-washi dark:text-sumi' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
