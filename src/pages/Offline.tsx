import { useNavigate } from 'react-router-dom';
import { Btn, Card, Notice, PageHeader, ProvenanceBadge } from '../components/ui';
import { useStored } from '../lib/storage';
import type { Accommodation, JourneyOption, Phrase, Trip } from '../lib/types';
import { useOnline } from '../lib/hooks';
import { PHRASES } from '../data/phrases';

export default function Offline() {
  const nav = useNavigate();
  const online = useOnline();
  const [hotels] = useStored<Accommodation[]>('hotels', []);
  const [routes, setRoutes] = useStored<JourneyOption[]>('savedRoutes', []);
  const [phrases] = useStored<Phrase[]>('savedPhrases', []);
  const [trip] = useStored<Trip | null>('trip', null);
  const [, setActive] = useStored<JourneyOption | null>('activeJourney', null);

  const age = (iso: string) => {
    const d = (Date.now() - new Date(iso).getTime()) / 86400000;
    return d < 1 ? 'today' : `${Math.floor(d)} day${d >= 2 ? 's' : ''} ago`;
  };

  return (
    <div>
      <PageHeader title="Saved offline" subtitle={online ? 'Everything here also works without internet' : 'You are offline'} />
      <div className="space-y-3 px-4">
        <Notice tone={online ? 'info' : 'ok'}>
          Always available offline: the app itself, {PHRASES.length} built-in phrases, emergency numbers, airport & etiquette guides, and everything you save. Live trains, places, AI and translation of new text need internet. Map tiles are only cached for areas you've already viewed (OpenStreetMap doesn't permit bulk downloading).
        </Notice>

        <Card onClick={() => nav('/hotels')}>
          <p className="font-bold">🏨 Accommodations ({hotels.length})</p>
          {hotels.map((h) => (
            <p key={h.id} className="text-sm">
              {h.name} <span className="opacity-60">· saved {age(h.updatedAt)}</span>
            </p>
          ))}
        </Card>

        <Card>
          <p className="font-bold">🧭 Saved routes ({routes.length})</p>
          {routes.length === 0 && <p className="text-sm opacity-60">Tap "⬇︎ Save" on a route to keep it offline.</p>}
          {routes.map((r) => (
            <div key={r.id + r.to.name} className="mt-2 rounded-xl bg-washi-100 dark:bg-sumi-700 p-2">
              <div className="flex items-center gap-2">
                <span className="flex-1 font-semibold">
                  {r.from.name} → {r.to.name}
                </span>
                <ProvenanceBadge p="cached" />
              </div>
              <p className="text-xs opacity-60">
                {r.label} · saved {age(r.fetchedAt)} · times/platforms may have changed
              </p>
              <div className="mt-1 flex gap-2">
                <Btn
                  className="!min-h-[40px] text-sm"
                  onClick={() => {
                    setActive({ ...r });
                    try {
                      localStorage.setItem('js:journeyStep', '0');
                    } catch {
                      /* ignore */
                    }
                    nav('/journey');
                  }}
                >
                  Open steps
                </Btn>
                <Btn variant="secondary" className="!min-h-[40px] text-sm" onClick={() => setRoutes((l) => l.filter((x) => x !== r))}>
                  Remove
                </Btn>
              </div>
            </div>
          ))}
        </Card>

        <Card onClick={() => nav('/translate?tab=saved')}>
          <p className="font-bold">⭐ Saved phrases ({phrases.length})</p>
        </Card>
        <Card onClick={() => nav('/trip')}>
          <p className="font-bold">🗓️ Trip & itineraries ({trip?.days.length ?? 0} {trip?.days.length === 1 ? 'day' : 'days'})</p>
        </Card>
        <Card onClick={() => nav('/emergency')}>
          <p className="font-bold">🆘 Emergency info</p>
        </Card>
        <Card onClick={() => nav('/airport')}>
          <p className="font-bold">✈️ Airport guides</p>
        </Card>
      </div>
    </div>
  );
}
