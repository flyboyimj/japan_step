import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Card, Empty, Notice, PageHeader, ShowCard, Sheet, inputCls } from '../components/ui';
import { useStored, uid } from '../lib/storage';
import type { Accommodation } from '../lib/types';
import { useLocation } from '../lib/geo';
import { api, getStatus } from '../lib/api';
import { STATIONS, nearestStation } from '../data/stations';

const blank = (): Accommodation => ({ id: uid(), name: '', type: 'hotel', addressEn: '', addressJa: '', updatedAt: new Date().toISOString() });

export function TaxiCard({ h, onClose }: { h: Accommodation; onClose: () => void }) {
  return (
    <ShowCard
      ja={h.addressJa || h.addressEn}
      sub={`${h.name}${h.phone ? `\n☎ ${h.phone}` : ''}\nこの住所までお願いします。`}
      en={`${h.addressEn}${h.addressJa ? '' : ' (add the Japanese address for taxi drivers)'}`}
      onClose={onClose}
    />
  );
}

export default function Hotels() {
  const nav = useNavigate();
  const [hotels, setHotels] = useStored<Accommodation[]>('hotels', []);
  const [edit, setEdit] = useState<Accommodation | null>(null);
  const [taxi, setTaxi] = useState<Accommodation | null>(null);

  const save = (h: Accommodation) => {
    setHotels((list) => {
      let next = list.some((x) => x.id === h.id) ? list.map((x) => (x.id === h.id ? h : x)) : [...list, h];
      if (h.isPrimary) next = next.map((x) => ({ ...x, isPrimary: x.id === h.id }));
      else if (!next.some((x) => x.isPrimary)) next = next.map((x, i) => ({ ...x, isPrimary: i === 0 }));
      return next;
    });
    setEdit(null);
  };

  return (
    <div>
      <PageHeader title="My accommodations" subtitle="Saved on this device · available offline" right={<Btn className="!min-h-[44px]" onClick={() => setEdit(blank())}>+ Add</Btn>} />
      <div className="space-y-3 px-4">
        {hotels.length === 0 && (
          <Empty icon="🏨" title="No hotel saved yet">
            Add your hotel, Airbnb or address. You'll get a one-tap "Take me home" button and a Japanese address card for taxi drivers — even offline.
          </Empty>
        )}
        {hotels.map((h) => (
          <Card key={h.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-lg font-bold">
                  {h.isPrimary && <span className="mr-1 rounded bg-hinomaru px-1.5 py-0.5 text-[10px] font-bold text-white align-middle">HOME BASE</span>}
                  {h.name}
                </p>
                <p className="text-sm opacity-70">{h.addressEn}</p>
                {h.addressJa && <p className="font-jp text-sm">{h.addressJa}</p>}
                <p className="mt-1 text-xs opacity-60">
                  {h.checkIn && `In ${h.checkIn}`} {h.checkOut && `· Out ${h.checkOut}`} {h.nearestStation && `· 🚉 ${h.nearestStation}`}
                </p>
                {h.reservation && <p className="text-xs opacity-60">Reservation: {h.reservation}</p>}
                {h.phone && (
                  <a href={`tel:${h.phone}`} className="text-sm font-semibold text-hinomaru">
                    ☎ {h.phone}
                  </a>
                )}
              </div>
              <button onClick={() => setEdit(h)} className="rounded-full bg-washi-100 dark:bg-sumi-700 px-3 py-2 text-sm font-semibold">
                Edit
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Btn onClick={() => nav(`/go?hotel=${h.id}`)} disabled={!h.coord && !h.nearestStation}>
                Take me here
              </Btn>
              <Btn variant="dark" onClick={() => setTaxi(h)}>
                🚕 Taxi card
              </Btn>
            </div>
            {!h.coord && !h.nearestStation && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Add a location or nearest station to enable directions.</p>}
          </Card>
        ))}
      </div>
      {edit && <HotelForm initial={edit} onSave={save} onCancel={() => setEdit(null)} onDelete={() => { setHotels((l) => l.filter((x) => x.id !== edit.id)); setEdit(null); }} />}
      {taxi && <TaxiCard h={taxi} onClose={() => setTaxi(null)} />}
    </div>
  );
}

function HotelForm({ initial, onSave, onCancel, onDelete }: { initial: Accommodation; onSave: (h: Accommodation) => void; onCancel: () => void; onDelete: () => void }) {
  const [h, setH] = useState<Accommodation>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const loc = useLocation();
  const set = <K extends keyof Accommodation>(k: K, v: Accommodation[K]) => setH((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (loc.state.status === 'ok' && msg === 'locating') {
      const c = loc.state.coord;
      setH((x) => ({ ...x, coord: c, nearestStation: x.nearestStation || nearestStation(c).en }));
      setMsg('Location saved from your phone.');
    }
  }, [loc.state, msg]);

  const locate = async () => {
    const q = h.addressJa || h.addressEn || h.name;
    const st = await getStatus();
    if (!st.geocode) {
      setMsg('Address lookup needs the Google Geocoding key. Tip: at the hotel, tap "Use my current location".');
      return;
    }
    try {
      const r = await api.geocode(q);
      if (r.results[0]) {
        setH((x) => ({ ...x, coord: r.results[0].coord, nearestStation: x.nearestStation || nearestStation(r.results[0].coord).en }));
        setMsg(`Found: ${r.results[0].address}`);
      } else setMsg('Address not found — check spelling.');
    } catch (e) {
      setMsg(`Lookup failed: ${(e as Error).message}`);
    }
  };

  return (
    <Sheet open onClose={onCancel} title={initial.name ? 'Edit accommodation' : 'Add accommodation'}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!h.name.trim()) return setMsg('Please enter a name.');
          onSave({ ...h, updatedAt: new Date().toISOString() });
        }}
      >
        <div className="grid grid-cols-4 gap-1">
          {(['hotel', 'airbnb', 'residence', 'other'] as const).map((t) => (
            <button type="button" key={t} onClick={() => set('type', t)} className={`rounded-xl py-2 text-sm font-bold capitalize ${h.type === t ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
              {t}
            </button>
          ))}
        </div>
        <L label="Name">
          <input className={inputCls} value={h.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Hotel Gracery Shinjuku" />
        </L>
        <L label="Address (English)">
          <input className={inputCls} value={h.addressEn} onChange={(e) => set('addressEn', e.target.value)} placeholder="1-19-1 Kabukicho, Shinjuku-ku, Tokyo" />
        </L>
        <L label="Address (Japanese) — copy from your booking email">
          <input className={`${inputCls} font-jp`} value={h.addressJa} onChange={(e) => set('addressJa', e.target.value)} placeholder="東京都新宿区歌舞伎町1-19-1" />
        </L>
        <div className="grid grid-cols-2 gap-2">
          <L label="Check-in">
            <input type="date" className={inputCls} value={h.checkIn ?? ''} onChange={(e) => set('checkIn', e.target.value)} />
          </L>
          <L label="Checkout">
            <input type="date" className={inputCls} value={h.checkOut ?? ''} onChange={(e) => set('checkOut', e.target.value)} />
          </L>
        </div>
        <L label="Phone">
          <input type="tel" className={inputCls} value={h.phone ?? ''} onChange={(e) => set('phone', e.target.value)} placeholder="03-1234-5678" />
        </L>
        <L label="Reservation number / details">
          <input className={inputCls} value={h.reservation ?? ''} onChange={(e) => set('reservation', e.target.value)} />
        </L>
        <L label="Nearest train station">
          <select className={inputCls} value={h.nearestStation ?? ''} onChange={(e) => set('nearestStation', e.target.value)}>
            <option value="">— choose —</option>
            {STATIONS.map((s) => (
              <option key={s.en} value={s.en}>
                {s.en} ({s.ja})
              </option>
            ))}
          </select>
        </L>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="secondary" onClick={locate}>
            🔎 Find address
          </Btn>
          <Btn
            variant="secondary"
            onClick={() => {
              setMsg('locating');
              loc.request();
            }}
          >
            📍 I'm here now
          </Btn>
        </div>
        {h.coord && <p className="text-xs opacity-60">Location: {h.coord.lat.toFixed(5)}, {h.coord.lng.toFixed(5)}</p>}
        {msg && msg !== 'locating' && <Notice tone="info">{msg}</Notice>}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={!!h.isPrimary} onChange={(e) => set('isPrimary', e.target.checked)} className="h-5 w-5 accent-hinomaru" /> Use for "Take Me Home"
        </label>
        <L label="Notes">
          <textarea className={inputCls} rows={2} value={h.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Door code, floor, landmarks…" />
        </L>
        <Btn type="submit" className="w-full">
          Save
        </Btn>
        {initial.name && (
          <Btn variant="ghost" className="w-full" onClick={onDelete}>
            Delete
          </Btn>
        )}
      </form>
    </Sheet>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function TakeMeHome() {
  const nav = useNavigate();
  const [hotels, , loaded] = useStored<Accommodation[]>('hotels', []);
  const [taxi, setTaxi] = useState<Accommodation | null>(null);
  const primary = hotels.find((h) => h.isPrimary) ?? hotels[0];
  if (!loaded) return null;
  if (!primary) return <Hotels />;
  return (
    <div>
      <PageHeader title="Take me home" subtitle={primary.name} back={false} right={<button onClick={() => nav('/hotels')} className="text-sm font-semibold text-hinomaru">All stays</button>} />
      <div className="space-y-3 px-4">
        <Card className="text-center">
          <p className="text-5xl">🏨</p>
          <p className="mt-1 text-2xl font-extrabold">{primary.name}</p>
          <p className="opacity-70">{primary.addressEn}</p>
          {primary.addressJa && <p className="font-jp text-lg">{primary.addressJa}</p>}
          {primary.nearestStation && <p className="mt-1 text-sm">🚉 Nearest station: {primary.nearestStation}</p>}
        </Card>
        <Btn className="w-full !min-h-[72px] text-xl" onClick={() => nav(`/go?hotel=${primary.id}`)} disabled={!primary.coord && !primary.nearestStation}>
          🧭 Directions back
        </Btn>
        <Btn variant="dark" className="w-full !min-h-[72px] text-xl" onClick={() => setTaxi(primary)}>
          🚕 Show address to taxi driver
        </Btn>
        {primary.phone && (
          <a href={`tel:${primary.phone}`} className="flex min-h-[60px] items-center justify-center rounded-2xl bg-washi-100 dark:bg-sumi-700 text-lg font-semibold">
            ☎ Call {primary.name}
          </a>
        )}
        <Notice tone="ok">Saved on this device — works without internet.</Notice>
        {hotels.length > 1 && (
          <div className="space-y-2">
            <p className="font-bold">Other stays</p>
            {hotels.filter((h) => h.id !== primary.id).map((h) => (
              <Card key={h.id} onClick={() => nav(`/go?hotel=${h.id}`)}>
                {h.name}
              </Card>
            ))}
          </div>
        )}
      </div>
      {taxi && <TaxiCard h={taxi} onClose={() => setTaxi(null)} />}
    </div>
  );
}
