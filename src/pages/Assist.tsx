import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Card, Notice, PageHeader, ShowCard } from '../components/ui';
import { useStored } from '../lib/storage';
import type { JourneyOption } from '../lib/types';
import { STAFF_PHRASES } from '../data/phrases';
import { useLocation } from '../lib/geo';
import { nearestStation } from '../data/stations';

interface Situation {
  id: keyof typeof STAFF_PHRASES;
  label: string;
  icon: string;
  advice: string[];
  recalc?: boolean;
  camera?: boolean;
}

const SITUATIONS: Situation[] = [
  {
    id: 'right_train',
    label: 'Am I on the right train?',
    icon: '🤔',
    advice: [
      'Look at the screen above the doors: it shows the line, destination and next stop in English.',
      'Compare the line colour and destination with your current step.',
      'Rapid/Express trains skip stations — check your stop appears on the stop list.',
      'Still unsure? Show the phrase below to a passenger or staff.',
    ],
    camera: true,
  },
  {
    id: 'missed_stop',
    label: 'I missed my stop',
    icon: '⏭️',
    advice: [
      'Don\'t panic — get off at the next station.',
      'Cross to the platform going the opposite direction (follow signs to the other side; you usually don\'t need to exit the gates).',
      'With an IC card the fare is adjusted automatically when you exit. With a paper ticket, pay any difference at the Fare Adjustment machine (精算機).',
    ],
    recalc: true,
  },
  {
    id: 'missed_train',
    label: 'I missed my train',
    icon: '🏃',
    advice: [
      'Local trains: just take the next one — city trains run every few minutes.',
      'Shinkansen / limited express with a reserved seat: on many JR services you may ride a later train the same day in a non-reserved car. Rules vary — show your ticket to staff at the ticket office (みどりの窓口).',
      'Changing a reservation before departure is often free once — ask staff.',
    ],
    recalc: true,
  },
  {
    id: 'wrong_train',
    label: 'I boarded the wrong train',
    icon: '🔀',
    advice: [
      'Get off at the next station.',
      'If it went the wrong direction: cross to the opposite platform and go back.',
      'If it was an express that skipped your stop: take a local train back.',
      'Tap "Recalculate from here" to plan again from where you are.',
    ],
    recalc: true,
  },
  {
    id: 'lost',
    label: 'I am lost',
    icon: '🧭',
    advice: ['Stand somewhere safe and out of the flow of people.', 'Tap "Recalculate from here" — JapanStep will use your location.', 'Police boxes (交番 koban) give directions and are everywhere in cities.'],
    recalc: true,
  },
  {
    id: 'platform',
    label: 'I can\'t find my platform',
    icon: '🪧',
    advice: [
      'Follow the line colour and symbol (e.g. green "JY"), not just the platform number.',
      'Big screens list departures: Destination, Platform (番線), Time, Train type.',
      'Take a photo of a sign and use camera translate if it\'s only in Japanese.',
    ],
    camera: true,
  },
  {
    id: 'exit',
    label: 'I can\'t find the station exit',
    icon: '🚪',
    advice: ['Yellow signs show exits (出口 deguchi). Exits have letters/numbers (A1, B2) or names (East Exit 東口).', 'Station maps near the gates show which exit is closest to landmarks.', 'If you exit the wrong side, many big stations have free passages — ask staff.'],
    camera: true,
  },
  {
    id: 'ticket',
    label: 'I need to buy a ticket',
    icon: '🎫',
    advice: ['Easiest: use an IC card (Suica/PASMO/ICOCA) — just tap.', 'Ticket machine: press "English", choose fare or destination, pay cash.', 'Unsure of the fare? Buy the cheapest and pay the difference at the Fare Adjustment machine before exiting.'],
  },
  {
    id: 'staff',
    label: 'I need to speak to a station employee',
    icon: '🙋',
    advice: ['Staff are at the manned gate window next to the ticket gates, or press the call button on the ticket machine.', 'Show them the Japanese message below — they are used to helping visitors.'],
  },
];

export default function Assist() {
  const nav = useNavigate();
  const [journey] = useStored<JourneyOption | null>('activeJourney', null);
  const [open, setOpen] = useState<Situation | null>(null);
  const [show, setShow] = useState<null | { ja: string; en: string; sub: string }>(null);
  const loc = useLocation();
  const dest = journey?.to.name ?? '';
  const destJa = journey?.steps.find((s) => s.toStation)?.toStation?.ja ?? journey?.to.name ?? '';

  const fill = (s: string, ja = false) => s.replace(/___/g, ja ? destJa || '＿＿' : dest || '___');

  const recalc = () => {
    loc.request();
    if (journey) nav(`/go?q=${encodeURIComponent(journey.to.name.replace(/ Station$/, ''))}`);
    else nav('/go');
  };

  return (
    <div>
      <PageHeader title="I need help" subtitle={journey ? `Journey to ${journey.to.name}` : 'Real-time travel assistance'} />
      <div className="space-y-3 px-4">
        {!open && (
          <div className="grid grid-cols-1 gap-2">
            {SITUATIONS.map((s) => (
              <Card key={s.id} onClick={() => setOpen(s)} className="flex items-center gap-3">
                <span className="text-3xl">{s.icon}</span>
                <span className="text-lg font-bold">{s.label}</span>
              </Card>
            ))}
            <Card onClick={() => nav('/translate?tab=camera')} className="flex items-center gap-3">
              <span className="text-3xl">📷</span>
              <span className="text-lg font-bold">Translate a sign or train display</span>
            </Card>
            <Card onClick={() => nav('/emergency')} className="flex items-center gap-3 border-hinomaru">
              <span className="text-3xl">🆘</span>
              <span className="text-lg font-bold text-hinomaru">Emergency</span>
            </Card>
          </div>
        )}

        {open && (
          <div className="space-y-3">
            <button onClick={() => setOpen(null)} className="text-sm font-semibold text-hinomaru">
              ← All help topics
            </button>
            <h2 className="text-2xl font-extrabold">
              {open.icon} {open.label}
            </h2>
            <ol className="list-decimal space-y-2 pl-6 text-lg">
              {open.advice.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>

            {(() => {
              const [en, ja, romaji] = STAFF_PHRASES[open.id];
              return (
                <button onClick={() => setShow({ ja: fill(ja, true), en: fill(en), sub: fill(romaji) })} className="w-full rounded-2xl border-2 border-hinomaru bg-white dark:bg-sumi-800 p-4 text-left">
                  <span className="text-xs font-bold uppercase text-hinomaru">Show to staff · tap for full screen</span>
                  <span className="mt-1 block font-jp text-xl font-bold">{fill(ja, true)}</span>
                  <span className="block text-sm opacity-70">{fill(en)}</span>
                </button>
              );
            })()}

            {open.recalc && (
              <>
                <Btn className="w-full" onClick={recalc}>
                  📍 Recalculate from here
                </Btn>
                {loc.state.status === 'ok' && (
                  <Notice tone="info">
                    You are near <b>{nearestStation(loc.state.coord).en}</b> (closest major station JapanStep knows offline).
                  </Notice>
                )}
                {loc.state.status === 'denied' && <Notice tone="warn">Location is off. Choose your current station manually on the next screen.</Notice>}
              </>
            )}
            {open.camera && (
              <Btn variant="secondary" className="w-full" onClick={() => nav('/translate?tab=camera')}>
                📷 Photograph a sign to translate
              </Btn>
            )}
            {journey && (
              <Btn variant="dark" className="w-full" onClick={() => nav('/journey')}>
                Back to my journey
              </Btn>
            )}
          </div>
        )}
      </div>
      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}
