import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Btn, Card, Empty, Notice, PageHeader, inputCls, usd, yen } from '../components/ui';
import { MONEY_GUIDES } from '../data/guides';
import { useFx } from '../lib/hooks';
import { useStored, uid } from '../lib/storage';
import type { Expense, Trip } from '../lib/types';

type Tab = 'convert' | 'expenses' | 'guide';

export default function Money() {
  const [p, setP] = useSearchParams();
  const tab = (p.get('tab') as Tab) ?? 'convert';
  return (
    <div>
      <PageHeader title="Money & IC Cards" subtitle="Converter · expenses · how to pay" />
      <div className="grid grid-cols-3 gap-1 px-4 pb-2">
        {(
          [
            ['convert', '💱 Convert'],
            ['expenses', '🧾 Expenses'],
            ['guide', '📖 Guide'],
          ] as [Tab, string][]
        ).map(([id, l]) => (
          <button key={id} onClick={() => setP({ tab: id })} className={`rounded-xl py-2.5 text-sm font-bold ${tab === id ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="px-4">
        {tab === 'convert' && <Converter />}
        {tab === 'expenses' && <Expenses />}
        {tab === 'guide' && (
          <div className="space-y-2">
            {MONEY_GUIDES.map((g) => (
              <details key={g.id} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4">
                <summary className="cursor-pointer text-lg font-bold">
                  {g.icon} {g.title}
                </summary>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  {g.body.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Converter() {
  const fx = useFx();
  const [jpy, setJpy] = useState('1000');
  const [usdIn, setUsdIn] = useState('');
  const yenVal = usdIn ? Number(usdIn) * fx.rate : Number(jpy);
  const usdVal = usdIn ? Number(usdIn) : Number(jpy) / fx.rate;
  const quick = [100, 500, 1000, 3000, 5000, 10000];
  return (
    <div className="space-y-3">
      <Card>
        <label className="block text-sm font-semibold">Japanese yen ¥</label>
        <input inputMode="decimal" className={`${inputCls} text-3xl font-bold`} value={usdIn ? Math.round(yenVal).toString() : jpy} onChange={(e) => { setUsdIn(''); setJpy(e.target.value.replace(/[^\d.]/g, '')); }} />
        <label className="mt-3 block text-sm font-semibold">US dollars $</label>
        <input inputMode="decimal" className={`${inputCls} text-3xl font-bold`} value={usdIn || (isFinite(usdVal) ? usdVal.toFixed(2) : '')} onChange={(e) => setUsdIn(e.target.value.replace(/[^\d.]/g, ''))} />
      </Card>
      <div className="grid grid-cols-3 gap-2">
        {quick.map((q) => (
          <button key={q} onClick={() => { setUsdIn(''); setJpy(String(q)); }} className="rounded-xl bg-washi-100 dark:bg-sumi-700 py-3 font-semibold">
            {yen(q)}
            <span className="block text-xs opacity-60">{usd(q, fx.rate)}</span>
          </button>
        ))}
      </div>
      <Notice tone={fx.stale ? 'warn' : 'ok'}>
        $1 = ¥{fx.rate.toFixed(2)} · {fx.source}
        {fx.date && ` · ${fx.date}`}
        {fx.stale && ' · saved rate, may be outdated'}. Card/ATM rates will differ slightly.
      </Notice>
    </div>
  );
}

const CATS: { id: Expense['category']; label: string; icon: string }[] = [
  { id: 'food', label: 'Food', icon: '🍜' },
  { id: 'transport', label: 'Transport', icon: '🚆' },
  { id: 'lodging', label: 'Lodging', icon: '🏨' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
  { id: 'sightseeing', label: 'Sights', icon: '🏯' },
  { id: 'other', label: 'Other', icon: '•' },
];

export function Expenses() {
  const fx = useFx();
  const [items, setItems] = useStored<Expense[]>('expenses', []);
  const [trip] = useStored<Trip | null>('trip', null);
  const [amt, setAmt] = useState('');
  const [cat, setCat] = useState<Expense['category']>('food');
  const [note, setNote] = useState('');
  const total = items.reduce((s, x) => s + x.amountJpy, 0);
  const byCat = useMemo(() => CATS.map((c) => ({ ...c, sum: items.filter((i) => i.category === c.id).reduce((s, x) => s + x.amountJpy, 0) })), [items]);
  const today = new Date().toISOString().slice(0, 10);
  const budget = trip?.budgetJpy;

  const add = () => {
    const n = Number(amt);
    if (!n || n <= 0) return;
    setItems((l) => [{ id: uid(), date: today, amountJpy: Math.round(n), category: cat, note: note.trim() || undefined }, ...l]);
    setAmt('');
    setNote('');
  };

  return (
    <div className="space-y-3">
      <Card>
        <p className="text-xs font-bold uppercase opacity-60">Total spent</p>
        <p className="text-3xl font-extrabold">
          {yen(total)} <span className="text-lg font-semibold opacity-60">{usd(total, fx.rate)}</span>
        </p>
        {budget ? (
          <>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-washi-200 dark:bg-sumi-600">
              <div className={`h-full ${total > budget ? 'bg-red-600' : 'bg-hinomaru'}`} style={{ width: `${Math.min(100, (total / budget) * 100)}%` }} />
            </div>
            <p className="mt-1 text-sm">
              {total > budget ? 'Over' : 'Left'}: {yen(Math.abs(budget - total))} of {yen(budget)} budget
            </p>
          </>
        ) : (
          <p className="text-xs opacity-60">Set a budget in My Trip to track it here.</p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {byCat.filter((c) => c.sum > 0).map((c) => (
            <div key={c.id} className="rounded-lg bg-washi-100 dark:bg-sumi-700 py-1.5">
              {c.icon} {c.label}
              <span className="block font-bold">{yen(c.sum)}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <p className="mb-2 font-bold">Add expense</p>
        <input inputMode="numeric" placeholder="Amount in ¥" className={`${inputCls} text-2xl font-bold`} value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ''))} />
        {amt && <p className="mt-1 text-sm opacity-60">≈ {usd(Number(amt), fx.rate)}</p>}
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {CATS.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-xl py-2 text-sm font-semibold ${cat === c.id ? 'bg-sumi text-white dark:bg-washi dark:text-sumi' : 'bg-washi-100 dark:bg-sumi-700'}`}>
              {c.icon} {c.label}
            </button>
          ))}
        </div>
        <input placeholder="Note (optional)" className={`${inputCls} mt-2`} value={note} onChange={(e) => setNote(e.target.value)} />
        <Btn className="mt-2 w-full" onClick={add} disabled={!amt}>
          Add
        </Btn>
      </Card>
      {items.length === 0 ? (
        <Empty icon="🧾" title="No expenses yet" />
      ) : (
        <div className="divide-y divide-washi-200 dark:divide-sumi-600 rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600">
          {items.map((x) => (
            <div key={x.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="text-xl">{CATS.find((c) => c.id === x.category)?.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{yen(x.amountJpy)}</p>
                <p className="truncate text-xs opacity-60">
                  {x.date} {x.note && `· ${x.note}`}
                </p>
              </div>
              <button aria-label="Delete expense" onClick={() => setItems((l) => l.filter((i) => i.id !== x.id))} className="h-9 w-9 rounded-full bg-washi-100 dark:bg-sumi-700">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
