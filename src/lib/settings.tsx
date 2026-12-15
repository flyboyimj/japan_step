import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useStored } from './storage';

export type ShortcutId =
  | 'navigate'
  | 'home'
  | 'trains'
  | 'airport'
  | 'translate'
  | 'restaurants'
  | 'shopping'
  | 'todo'
  | 'nightlife'
  | 'konbini'
  | 'pharmacy'
  | 'restroom'
  | 'atm'
  | 'emergency'
  | 'trip'
  | 'concierge'
  | 'money'
  | 'etiquette'
  | 'lockers'
  | 'hospital'
  | 'popular';

export const DEFAULT_SHORTCUTS: ShortcutId[] = [
  'navigate',
  'popular',
  'home',
  'trains',
  'airport',
  'translate',
  'restaurants',
  'shopping',
  'todo',
  'nightlife',
  'konbini',
  'pharmacy',
  'restroom',
  'atm',
  'emergency',
  'trip',
];

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  shortcuts: ShortcutId[];
  speakSteps: boolean;
  vibrate: boolean;
  textSize: 'normal' | 'large' | 'xl';
  usdRateFallback: number;
  luggageDefault: boolean;
  onboarded: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  shortcuts: DEFAULT_SHORTCUTS,
  speakSteps: false,
  vibrate: true,
  textSize: 'large',
  usdRateFallback: 150,
  luggageDefault: false,
  onboarded: false,
};

const Ctx = createContext<{ settings: Settings; update: (p: Partial<Settings>) => void }>({ settings: DEFAULT_SETTINGS, update: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useStored<Settings>('settings', DEFAULT_SETTINGS);
  const merged = { ...DEFAULT_SETTINGS, ...settings };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = merged.theme === 'dark' || (merged.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1A1A1A' : '#BC002D');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [merged.theme]);

  useEffect(() => {
    document.documentElement.style.fontSize = merged.textSize === 'xl' ? '20px' : merged.textSize === 'large' ? '18px' : '16px';
  }, [merged.textSize]);

  return <Ctx.Provider value={{ settings: merged, update: (p) => setSettings((s) => ({ ...DEFAULT_SETTINGS, ...s, ...p })) }}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
