import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Notice, PageHeader, inputCls } from '../components/ui';
import { api, getStatus } from '../lib/api';
import { useStored } from '../lib/storage';
import { useLocation, nearestCity } from '../lib/geo';
import { speak, useVoiceInput } from '../lib/speech';
import type { Accommodation, JourneyOption, Trip } from '../lib/types';

type Msg = { role: 'user' | 'assistant'; content: string; local?: boolean };

const SUGGESTIONS = [
  'How do I get back to my hotel?',
  'Which train should I take?',
  'Where can I find a pharmacy?',
  'Find a good restaurant near me.',
  'Find R&B or hip-hop nightlife near me.',
  'What can I do in Tokyo today?',
  'Plan a day trip to Kyoto.',
  'I missed my train. What should I do?',
  'Find the easiest route with my luggage.',
];

/** Offline intent router: answers common questions by sending the user to the right feature. */
function localAnswer(q: string): { text: string; to?: string; label?: string } | null {
  const s = q.toLowerCase();
  if (/hotel|home|back to my|airbnb/.test(s)) return { text: 'Tap below for one-tap directions to your saved accommodation and a Japanese taxi card.', to: '/take-me-home', label: 'Take me home' };
  if (/pharmac|medicine|drug/.test(s)) return { text: 'Here are pharmacies near you. Say "kusuri" (medicine) or show the Medical phrases to staff.', to: '/nearby/pharmacy', label: 'Pharmacies near me' };
  if (/restroom|toilet|bathroom/.test(s)) return { text: 'Convenience stores, stations and department stores have free restrooms.', to: '/nearby/restroom', label: 'Restrooms near me' };
  if (/atm|cash|money/.test(s)) return { text: '7-Eleven and Japan Post ATMs accept most foreign cards.', to: '/nearby/atm', label: 'ATMs near me' };
  if (/nightlife|club|hip.?hop|r&b|bar/.test(s)) return { text: 'Here are nightlife spots near you. For specific music genres, the live AI concierge can search when configured.', to: '/nearby/nightlife', label: 'Nightlife near me' };
  if (/restaurant|eat|food|ramen|sushi|hungry/.test(s)) return { text: 'Here are restaurants near you.', to: '/nearby/restaurant', label: 'Restaurants near me' };
  if (/shop|mall|buy/.test(s)) return { text: 'Here are shopping spots near you.', to: '/nearby/mall', label: 'Shopping near me' };
  if (/missed|wrong train|lost|platform|exit/.test(s)) return { text: 'Open the help menu for step-by-step recovery and a Japanese message for station staff.', to: '/help', label: 'I need help' };
  if (/luggage|suitcase/.test(s)) return { text: 'When you plan a route, choose the 🧳 Luggage-friendly option — it favours direct trains, airport buses and taxis.', to: '/go', label: 'Plan a route' };
  if (/train|subway|metro|shinkansen/.test(s)) return { text: 'Tell me where you\'re going and I\'ll break the trip into steps.', to: '/trains', label: 'Trains & subway' };
  if (/kyoto|day trip|plan|itinerary|today|things to do/.test(s)) return { text: 'Use My Trip to build a day plan, or see things to do nearby.', to: '/trip', label: 'Open trip planner' };
  if (/sign|menu|translate|say/.test(s)) return { text: 'Use the camera to translate signs and menus, or type a phrase.', to: '/translate', label: 'Translate' };
  if (/emergenc|police|ambulance|hospital/.test(s)) return { text: 'Police 110 · Ambulance/Fire 119.', to: '/emergency', label: 'Emergency' };
  return null;
}

export default function Concierge() {
  const nav = useNavigate();
  const [msgs, setMsgs] = useStored<Msg[]>('chat', []);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [links, setLinks] = useState<Record<number, { to: string; label: string }>>({});
  const [hotels] = useStored<Accommodation[]>('hotels', []);
  const [journey] = useStored<JourneyOption | null>('activeJourney', null);
  const [trip] = useStored<Trip | null>('trip', null);
  const loc = useLocation();
  const endRef = useRef<HTMLDivElement>(null);
  const voice = useVoiceInput((t) => send(t));

  useEffect(() => {
    getStatus().then((s) => setAiOn(s.ai));
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs.length, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    const history: Msg[] = [...msgs, { role: 'user', content: q }];
    setMsgs(history);
    setBusy(true);
    const local = localAnswer(q);
    if (aiOn) {
      try {
        const here = loc.state.status === 'ok' ? loc.state.coord : undefined;
        const r = await api.chat(
          history.filter((m) => !m.local).slice(-12).map(({ role, content }) => ({ role, content })),
          {
            nowJapan: new Date().toLocaleString('en-US', { timeZone: 'Asia/Tokyo' }),
            approxArea: here ? nearestCity(here)?.name : undefined,
            location: here ? { lat: +here.lat.toFixed(3), lng: +here.lng.toFixed(3) } : undefined,
            hotel: hotels.find((h) => h.isPrimary)?.name,
            hotelStation: hotels.find((h) => h.isPrimary)?.nearestStation,
            activeJourney: journey ? `${journey.label} to ${journey.to.name}` : undefined,
            interests: trip?.interests,
          },
        );
        const next = [...history, { role: 'assistant' as const, content: r.reply }];
        setMsgs(next);
        if (local?.to) setLinks((l) => ({ ...l, [next.length - 1]: { to: local.to!, label: local.label! } }));
        setBusy(false);
        return;
      } catch (e) {
        history.push({ role: 'assistant', content: `(The AI concierge is unavailable right now: ${(e as Error).message}.)`, local: true });
      }
    }
    const ans = local ?? { text: 'I can help with directions, trains, translation, nearby places, your hotel and emergencies. The full conversational AI needs the server\'s ANTHROPIC_API_KEY (see README).' };
    const next = [...history, { role: 'assistant' as const, content: ans.text, local: true }];
    setMsgs(next);
    if (ans.to) setLinks((l) => ({ ...l, [next.length - 1]: { to: ans.to!, label: ans.label! } }));
    setBusy(false);
  }

  return (
    <div className="flex min-h-[calc(100dvh-140px)] flex-col">
      <PageHeader title="Travel Concierge" subtitle={aiOn ? 'AI assistant · ask anything' : 'Offline helper · AI not configured'} right={msgs.length > 0 ? <button className="text-sm font-semibold text-hinomaru" onClick={() => { setMsgs([]); setLinks({}); }}>Clear</button> : undefined} />
      <div className="flex-1 space-y-3 px-4">
        {aiOn === false && <Notice tone="info">The conversational AI isn't connected, so answers come from JapanStep's built-in helper and link you to the right tool.</Notice>}
        {msgs.length === 0 && (
          <div className="grid gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-2xl border border-washi-300 dark:border-sumi-600 px-4 py-3 text-left font-semibold">
                {s}
              </button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 ${m.role === 'user' ? 'bg-hinomaru text-white' : 'bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600'}`}>
              {m.content}
              {m.role === 'assistant' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {links[i] && (
                    <button onClick={() => nav(links[i].to)} className="rounded-full bg-sumi px-3 py-1.5 text-sm font-semibold text-white dark:bg-washi dark:text-sumi">
                      {links[i].label} →
                    </button>
                  )}
                  <button onClick={() => speak(m.content)} className="rounded-full bg-washi-100 dark:bg-sumi-700 px-3 py-1.5 text-sm" aria-label="Read aloud">
                    🔊
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm opacity-60">Thinking…</p>}
        <div ref={endRef} />
      </div>
      <form
        className="sticky bottom-[64px] mt-3 flex gap-2 bg-washi/95 dark:bg-sumi/95 px-4 py-2 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input value={voice.listening ? voice.interim || 'Listening…' : input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything about your trip…" className={inputCls} />
        <button type="button" onClick={voice.listening ? voice.stop : voice.start} aria-label="Speak" className={`h-[52px] w-[52px] shrink-0 rounded-2xl text-xl ${voice.listening ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
          🎤
        </button>
        <Btn type="submit" disabled={busy || !input.trim()} className="shrink-0">
          Send
        </Btn>
      </form>
    </div>
  );
}
