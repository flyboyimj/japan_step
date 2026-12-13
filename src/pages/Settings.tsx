import { useEffect, useState } from 'react';
import { Btn, Card, Notice, PageHeader, inputCls } from '../components/ui';
import { SHORTCUTS } from '../components/shortcuts';
import { DEFAULT_SHORTCUTS, useSettings, type ShortcutId } from '../lib/settings';
import { useApiStatus } from '../lib/hooks';
import { canListen, canSpeak, speak } from '../lib/speech';

export default function Settings() {
  const { settings, update } = useSettings();
  const status = useApiStatus();
  const [confirmReset, setConfirmReset] = useState(false);
  const all = Object.keys(SHORTCUTS) as ShortcutId[];
  const on = settings.shortcuts;

  useEffect(() => {
    if (location.hash.includes('shortcuts')) document.getElementById('shortcuts')?.scrollIntoView();
  }, []);

  const move = (id: ShortcutId, d: -1 | 1) => {
    const i = on.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= on.length) return;
    const next = [...on];
    [next[i], next[j]] = [next[j], next[i]];
    update({ shortcuts: next });
  };

  return (
    <div>
      <PageHeader title="Settings" />
      <div className="space-y-4 px-4">
        <Card>
          <p className="mb-2 font-bold">Appearance</p>
          <div className="grid grid-cols-3 gap-1">
            {(['system', 'light', 'dark'] as const).map((t) => (
              <button key={t} onClick={() => update({ theme: t })} className={`rounded-xl py-2.5 font-bold capitalize ${settings.theme === t ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
                {t === 'system' ? 'Auto' : t}
              </button>
            ))}
          </div>
          <p className="mb-1 mt-3 text-sm font-semibold">Text size</p>
          <div className="grid grid-cols-3 gap-1">
            {(['normal', 'large', 'xl'] as const).map((t) => (
              <button key={t} onClick={() => update({ textSize: t })} className={`rounded-xl py-2.5 font-bold ${settings.textSize === t ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
                {t === 'normal' ? 'A' : t === 'large' ? 'A+' : 'A++'}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <p className="mb-2 font-bold">Navigation</p>
          <Toggle label="Speak each step aloud" checked={settings.speakSteps} onChange={(v) => update({ speakSteps: v })} />
          <Toggle label="Vibrate on each new step (Android)" checked={settings.vibrate} onChange={(v) => update({ vibrate: v })} />
          <Toggle label="I usually travel with big luggage" checked={settings.luggageDefault} onChange={(v) => update({ luggageDefault: v })} />
          {canSpeak && (
            <Btn variant="secondary" className="mt-2 w-full" onClick={() => speak('こんにちは。JapanStepへようこそ。', 'ja-JP')}>
              🔊 Test Japanese voice
            </Btn>
          )}
          {!canSpeak && <p className="text-sm text-amber-700">Spoken directions aren't supported in this browser.</p>}
          {!canListen && <p className="text-sm text-amber-700">Voice input isn't supported in this browser — typing still works.</p>}
        </Card>

        <Card>
          <p className="mb-2 font-bold" id="shortcuts">
            Home screen shortcuts
          </p>
          <p className="mb-2 text-sm opacity-70">Turn shortcuts on or off and reorder them.</p>
          <div className="space-y-1">
            {[...on, ...all.filter((a) => !on.includes(a))].map((id) => {
              const s = SHORTCUTS[id];
              const enabled = on.includes(id);
              return (
                <div key={id} className="flex items-center gap-2 rounded-xl bg-washi-100 dark:bg-sumi-700 px-3 py-2">
                  <input type="checkbox" aria-label={`Show ${s.label}`} checked={enabled} onChange={(e) => update({ shortcuts: e.target.checked ? [...on, id] : on.filter((x) => x !== id) })} className="h-5 w-5 accent-hinomaru" />
                  <span className="text-xl">{s.icon}</span>
                  <span className={`flex-1 font-semibold ${enabled ? '' : 'opacity-50'}`}>{s.label}</span>
                  {enabled && (
                    <>
                      <button aria-label="Move up" onClick={() => move(id, -1)} className="h-9 w-9 rounded-full bg-white dark:bg-sumi-800">
                        ↑
                      </button>
                      <button aria-label="Move down" onClick={() => move(id, 1)} className="h-9 w-9 rounded-full bg-white dark:bg-sumi-800">
                        ↓
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <Btn variant="ghost" onClick={() => update({ shortcuts: DEFAULT_SHORTCUTS })}>
            Reset to default
          </Btn>
        </Card>

        <Card>
          <p className="mb-2 font-bold">Currency fallback</p>
          <label className="text-sm">
            Yen per US dollar when offline and no saved rate exists
            <input inputMode="decimal" className={inputCls} value={settings.usdRateFallback} onChange={(e) => update({ usdRateFallback: Number(e.target.value) || 150 })} />
          </label>
        </Card>

        <Card>
          <p className="mb-2 font-bold">Connected services</p>
          {!status ? (
            <p>Checking…</p>
          ) : !status.online ? (
            <Notice tone="warn">JapanStep server not reachable — running in offline/demo mode.</Notice>
          ) : (
            <ul className="space-y-1 text-sm">
              {(
                [
                  ['Live train routing (NAVITIME)', status.transit],
                  ['Nearby places (Google Places)', status.places],
                  ['Address search (Google Geocoding)', status.geocode],
                  ['Walking/driving routes (Google Routes)', status.routes],
                  ['Translation', status.translate],
                  ['AI concierge (Claude)', status.ai],
                  ['Camera translation (Claude vision)', status.vision],
                  ['Exchange rates', status.fx],
                ] as [string, boolean][]
              ).map(([l, ok]) => (
                <li key={l}>
                  {ok ? '✅' : '⚪️'} {l} {ok ? '' : '— not configured (demo / offline fallback)'}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <p className="mb-2 font-bold">Privacy</p>
          <p className="text-sm opacity-80">
            Hotels, trips, expenses and phrases are stored only on this device. Location and camera are used only when you tap a feature that needs them. When live services are on, searches, photos and chat messages are sent through the JapanStep server to the providers listed above; nothing is stored on the server.
          </p>
          {!confirmReset ? (
            <Btn variant="ghost" onClick={() => setConfirmReset(true)}>
              Erase all data on this device…
            </Btn>
          ) : (
            <Btn
              variant="danger"
              className="mt-2 w-full"
              onClick={() => {
                try {
                  localStorage.clear();
                  indexedDB.deleteDatabase('japanstep');
                } catch {
                  /* ignore */
                }
                location.reload();
              }}
            >
              Yes, erase everything
            </Btn>
          )}
        </Card>
        <p className="pb-4 text-center text-xs opacity-50">JapanStep v1.0 · Explore Japan. One step at a time.</p>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-[48px] items-center justify-between gap-3">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-6 w-6 accent-hinomaru" />
    </label>
  );
}
