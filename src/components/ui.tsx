import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Maybe, Provenance } from '../lib/types';
import { speak } from '../lib/speech';

export function PageHeader({ title, subtitle, back = true, right }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="flex items-center gap-3 px-4 pt-3 pb-2">
      {back && (
        <button aria-label="Back" onClick={() => (history.length > 1 ? nav(-1) : nav('/'))} className="h-11 w-11 shrink-0 rounded-full bg-washi-100 dark:bg-sumi-700 text-xl font-bold">
          ←
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold leading-tight truncate">{title}</h1>
        {subtitle && <p className="text-sm text-sumi/60 dark:text-washi/60 truncate">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={`block w-full text-left rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4 ${onClick ? 'active:scale-[0.99] transition' : ''} ${className}`}>
      {children}
    </C>
  );
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled,
  type = 'button',
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}) {
  const v = {
    primary: 'bg-hinomaru text-white active:bg-hinomaru-dark',
    danger: 'bg-hinomaru text-white active:bg-hinomaru-dark',
    dark: 'bg-sumi text-white dark:bg-washi dark:text-sumi',
    secondary: 'bg-washi-100 dark:bg-sumi-700 text-sumi dark:text-washi border border-washi-200 dark:border-sumi-600',
    ghost: 'bg-transparent text-hinomaru dark:text-red-300 underline-offset-4',
  }[variant];
  return (
    <button type={type} aria-label={ariaLabel} disabled={disabled} onClick={onClick} className={`min-h-[52px] rounded-2xl px-4 py-3 font-semibold text-base disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  );
}

const PROV: Record<Provenance, { label: string; cls: string; help: string }> = {
  live: { label: 'LIVE', cls: 'bg-emerald-600 text-white', help: 'From a live data provider just now.' },
  reference: { label: 'REFERENCE — NOT LIVE', cls: 'bg-amber-500 text-black', help: 'Researched typical route. Platforms, times and fares are not verified.' },
  demo: { label: 'DEMO DATA', cls: 'bg-fuchsia-600 text-white', help: 'Simulated sample data — not real places or directions.' },
  estimate: { label: 'ESTIMATE', cls: 'bg-sky-600 text-white', help: 'Calculated by the app; approximate.' },
  cached: { label: 'SAVED / MAY BE OUTDATED', cls: 'bg-slate-500 text-white', help: 'Saved earlier on this device.' },
};

export function ProvenanceBadge({ p, className = '' }: { p: Provenance; className?: string }) {
  const x = PROV[p];
  return (
    <span title={x.help} className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${x.cls} ${className}`}>
      {x.label}
    </span>
  );
}

export function provenanceHelp(p: Provenance) {
  return PROV[p].help;
}

export function Field({ label, m, fmt }: { label: string; m?: Maybe<string | number | boolean>; fmt?: (v: string | number | boolean) => string }) {
  if (!m) return null;
  const val = m.value == null ? 'Not verified' : fmt ? fmt(m.value) : String(m.value);
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-washi-200 dark:border-sumi-600 last:border-0">
      <span className="text-sm text-sumi/60 dark:text-washi/60">{label}</span>
      <span className="text-right">
        <span className={`font-semibold ${m.value == null ? 'text-amber-700 dark:text-amber-400' : ''}`}>{val}</span>
        {!m.verified && m.value != null && <span className="ml-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">UNVERIFIED</span>}
        {m.note && <span className="block text-xs text-sumi/60 dark:text-washi/60 max-w-[16rem]">{m.note}</span>}
      </span>
    </div>
  );
}

export function LineChip({ name, color, symbol }: { name: string; color: string; symbol?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-washi-200 dark:border-sumi-600 px-2 py-0.5 text-sm font-semibold">
      <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded px-1 text-[10px] font-black text-white" style={{ background: color, color: isLight(color) ? '#000' : '#fff' }}>
        {symbol ?? ''}
      </span>
      {name}
    </span>
  );
}

function isLight(hex: string) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 170;
}

/** Full-screen Japanese text for showing to staff / taxi drivers. */
export function ShowCard({ ja, en, sub, onClose }: { ja: string; en?: string; sub?: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex flex-col bg-white text-black">
      <div className="flex items-center justify-between p-4">
        <button onClick={() => speak(ja, 'ja-JP')} className="rounded-full bg-washi-100 px-4 py-3 font-semibold">🔊 Play</button>
        <button onClick={onClose} className="rounded-full bg-sumi px-5 py-3 font-semibold text-white">Close ✕</button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="font-jp font-bold leading-snug break-words" style={{ fontSize: ja.length > 40 ? '2rem' : ja.length > 20 ? '2.6rem' : '3.4rem' }}>
          {ja}
        </p>
        {sub && <p className="whitespace-pre-line font-jp text-2xl text-black/70">{sub}</p>}
        {en && <p className="text-lg text-black/50">{en}</p>}
      </div>
      <p className="pb-6 text-center text-sm text-black/40">Show this screen · この画面をお見せします</p>
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'error' | 'ok' }) {
  const cls = {
    info: 'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950 dark:text-sky-100 dark:border-sky-800',
    warn: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-800',
    error: 'bg-red-50 text-red-900 border-red-200 dark:bg-red-950 dark:text-red-100 dark:border-red-800',
    ok: 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:border-emerald-800',
  }[tone];
  return <div className={`rounded-xl border px-3 py-2 text-sm ${cls}`}>{children}</div>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-washi dark:bg-sumi p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-washi-100 dark:bg-sumi-700 text-lg" aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <div className="text-5xl">{icon}</div>
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="text-sm text-sumi/60 dark:text-washi/60 max-w-xs">{children}</div>}
    </div>
  );
}

export const yen = (n: number | null | undefined) => (n == null ? '—' : `¥${Math.round(n).toLocaleString('en-US')}`);
export const usd = (n: number | null | undefined, rate: number) => (n == null ? '—' : `$${(n / rate).toFixed(n / rate < 10 ? 2 : 0)}`);

export const inputCls =
  'w-full min-h-[52px] rounded-2xl border border-washi-300 dark:border-sumi-600 bg-white dark:bg-sumi-800 px-4 py-3 text-base outline-none focus:border-hinomaru';
