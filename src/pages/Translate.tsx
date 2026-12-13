import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Btn, Card, Empty, Notice, PageHeader, ProvenanceBadge, ShowCard, inputCls } from '../components/ui';
import { PHRASES, PHRASE_CATEGORIES, offlineTranslate } from '../data/phrases';
import { api, getStatus } from '../lib/api';
import { speak, useVoiceInput } from '../lib/speech';
import { useStored, uid } from '../lib/storage';
import type { Phrase } from '../lib/types';

type Tab = 'text' | 'camera' | 'phrases' | 'saved';

export default function Translate() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'text';
  const [savedPhrases, setSavedPhrases] = useStored<Phrase[]>('savedPhrases', []);
  const [show, setShow] = useState<null | { ja: string; en?: string; sub?: string }>(null);

  const toggleSave = (p: Phrase) =>
    setSavedPhrases((s) => (s.some((x) => x.ja === p.ja) ? s.filter((x) => x.ja !== p.ja) : [{ ...p, id: p.id || uid() }, ...s]));
  const isSaved = (p: { ja: string }) => savedPhrases.some((x) => x.ja === p.ja);

  return (
    <div>
      <PageHeader title="Translate" subtitle="English ⇄ Japanese · voice · camera" back={false} />
      <div className="sticky top-[57px] z-30 grid grid-cols-4 gap-1 bg-washi/95 dark:bg-sumi/95 px-4 py-2 backdrop-blur">
        {(
          [
            ['text', '⌨️ Text'],
            ['camera', '📷 Camera'],
            ['phrases', '📚 Phrases'],
            ['saved', `⭐ Saved`],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} onClick={() => setParams({ tab: id })} className={`rounded-xl py-2.5 text-sm font-bold ${tab === id ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="px-4 pt-2">
        {tab === 'text' && <TextTranslate onShow={setShow} onSave={toggleSave} isSaved={isSaved} />}
        {tab === 'camera' && <CameraTranslate onShow={setShow} />}
        {tab === 'phrases' && <Phrasebook onShow={setShow} onSave={toggleSave} isSaved={isSaved} />}
        {tab === 'saved' &&
          (savedPhrases.length === 0 ? (
            <Empty icon="⭐" title="No saved phrases yet">
              Tap ☆ on any phrase or translation. Saved phrases work offline.
            </Empty>
          ) : (
            <div className="space-y-2">
              <Notice tone="ok">Saved on this device — available offline.</Notice>
              {savedPhrases.map((p) => (
                <PhraseRow key={p.ja} p={p} onShow={setShow} onSave={toggleSave} saved />
              ))}
            </div>
          ))}
      </div>
      {show && <ShowCard ja={show.ja} en={show.en} sub={show.sub} onClose={() => setShow(null)} />}
    </div>
  );
}

function TextTranslate({ onShow, onSave, isSaved }: { onShow: (s: { ja: string; en?: string; sub?: string }) => void; onSave: (p: Phrase) => void; isSaved: (p: { ja: string }) => boolean }) {
  const [dir, setDir] = useState<'en-ja' | 'ja-en'>('en-ja');
  const [text, setText] = useState('');
  const [out, setOut] = useState<null | { text: string; romaji?: string; source: 'live' | 'offline'; provider?: string }>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const target = dir === 'en-ja' ? 'ja' : 'en';

  const run = async (t = text) => {
    if (!t.trim()) return;
    setBusy(true);
    setErr(null);
    setOut(null);
    const st = await getStatus();
    let result: typeof out = null;
    if (st.translate) {
      try {
        const r = await api.translate(t, target);
        result = { text: r.text, romaji: r.romaji, source: 'live', provider: r.provider };
      } catch (e) {
        setErr(`Live translation failed (${(e as Error).message}). Trying the offline phrasebook…`);
      }
    }
    if (!result) {
      const p = offlineTranslate(t, target);
      if (p) result = { text: target === 'ja' ? p.ja : p.en, romaji: p.romaji, source: 'offline' };
      else if (!st.translate)
        setErr('Offline: free-text translation needs the translation service (see README). Matching phrasebook entries work offline — try "Where is the station?"');
      else setErr((e) => e ?? 'No offline match found.');
    }
    setOut(result);
    setBusy(false);
    if (result && auto) speak(result.text, target === 'ja' ? 'ja-JP' : 'en-US');
  };

  const voice = useVoiceInput(
    (t) => {
      setText(t);
      run(t);
    },
    dir === 'en-ja' ? 'en-US' : 'ja-JP',
  );

  const ja = out ? (target === 'ja' ? out.text : text) : '';
  const en = out ? (target === 'ja' ? text : out.text) : '';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center font-bold">
        <span>{dir === 'en-ja' ? 'English' : '日本語 Japanese'}</span>
        <button aria-label="Swap languages" onClick={() => { setDir((d) => (d === 'en-ja' ? 'ja-en' : 'en-ja')); setOut(null); }} className="h-11 w-11 rounded-full bg-washi-100 dark:bg-sumi-700 text-lg">
          ⇄
        </button>
        <span>{dir === 'en-ja' ? '日本語 Japanese' : 'English'}</span>
      </div>
      <textarea
        value={voice.listening ? voice.interim || 'Listening…' : text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder={dir === 'en-ja' ? 'Type or speak in English…' : '日本語を入力または話してください…'}
        className={`${inputCls} text-lg`}
      />
      <div className="grid grid-cols-2 gap-2">
        <Btn variant={voice.listening ? 'primary' : 'secondary'} onClick={voice.listening ? voice.stop : voice.start}>
          🎤 {voice.listening ? 'Stop' : dir === 'en-ja' ? 'Speak English' : '日本語で話す'}
        </Btn>
        <Btn onClick={() => run()} disabled={busy || !text.trim()}>
          {busy ? 'Translating…' : 'Translate'}
        </Btn>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="h-5 w-5 accent-hinomaru" /> Read translation aloud automatically (voice conversation)
      </label>
      {voice.error && <Notice tone="warn">{voice.error}</Notice>}
      {err && <Notice tone="warn">{err}</Notice>}
      {out && (
        <Card>
          <div className="mb-1 flex items-center gap-2">
            {out.source === 'live' && <ProvenanceBadge p="live" />}
            <span className="text-xs opacity-60">{out.source === 'live' ? `Translated by ${out.provider}` : '📚 Matched in the built-in offline phrasebook'}</span>
          </div>
          <p className={`${target === 'ja' ? 'font-jp text-3xl' : 'text-2xl'} font-bold leading-snug`}>{out.text}</p>
          {out.romaji && target === 'ja' && <p className="mt-1 text-sumi/60 dark:text-washi/60">{out.romaji}</p>}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Btn variant="secondary" onClick={() => speak(out.text, target === 'ja' ? 'ja-JP' : 'en-US')}>
              🔊 Play
            </Btn>
            <Btn variant="secondary" onClick={() => onShow({ ja: ja, en, sub: out.romaji })}>
              ⛶ Show
            </Btn>
            <Btn variant="secondary" onClick={() => onSave({ id: uid(), en, ja, romaji: out.romaji ?? '', category: 'My phrases' })}>
              {isSaved({ ja }) ? '★ Saved' : '☆ Save'}
            </Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

async function fileToJpegBase64(file: File, max = 1600): Promise<{ data: string; type: string; preview: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const preview = c.toDataURL('image/jpeg', 0.85);
    return { data: preview.split(',')[1], type: 'image/jpeg', preview };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function CameraTranslate({ onShow }: { onShow: (s: { ja: string; en?: string }) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'sign' | 'menu' | 'general'>('sign');
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<Awaited<ReturnType<typeof api.vision>> | null>(null);

  const onFile = async (f?: File) => {
    if (!f) return;
    setErr(null);
    setRes(null);
    setBusy(true);
    try {
      const img = await fileToJpegBase64(f);
      setPreview(img.preview);
      const st = await getStatus();
      if (!st.vision) {
        setErr('Camera translation needs the AI service on the JapanStep server (ANTHROPIC_API_KEY — see README). Your photo was not uploaded anywhere.');
        return;
      }
      setRes(await api.vision(img.data, img.type, mode));
    } catch (e) {
      setErr(`Could not translate the photo: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ['sign', '🪧 Sign / display'],
            ['menu', '🍱 Menu'],
            ['general', '📄 Anything'],
          ] as const
        ).map(([id, l]) => (
          <button key={id} onClick={() => setMode(id)} className={`rounded-xl py-2.5 text-sm font-bold ${mode === id ? 'bg-sumi text-white dark:bg-washi dark:text-sumi' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {l}
          </button>
        ))}
      </div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <Btn className="w-full !min-h-[72px] text-lg" onClick={() => fileRef.current?.click()} disabled={busy}>
        📷 {busy ? 'Reading the photo…' : 'Take or choose a photo'}
      </Btn>
      <p className="text-xs text-sumi/60 dark:text-washi/60">Camera permission is only requested when you tap the button. Photos are sent to the JapanStep server for translation and not stored.</p>
      {preview && <img src={preview} alt="Photo to translate" className="max-h-64 w-full rounded-2xl object-contain bg-black/5" />}
      {err && <Notice tone="warn">{err}</Notice>}
      {res && (
        <Card>
          <ProvenanceBadge p="live" />
          <p className="mt-2 text-xs font-bold uppercase opacity-60">Japanese text found</p>
          <p className="font-jp text-lg">{res.original || '—'}</p>
          <p className="mt-2 text-xs font-bold uppercase opacity-60">English</p>
          <p className="text-xl font-bold">{res.translation}</p>
          {res.notes && <p className="mt-2 text-sm opacity-80">💡 {res.notes}</p>}
          {res.items && res.items.length > 0 && (
            <ul className="mt-3 divide-y divide-washi-200 dark:divide-sumi-600">
              {res.items.map((it, i) => (
                <li key={i} className="py-2">
                  <button className="w-full text-left" onClick={() => onShow({ ja: it.ja, en: it.en })}>
                    <span className="flex justify-between gap-2">
                      <span className="font-bold">{it.en}</span>
                      {it.price && <span className="font-semibold">{it.price}</span>}
                    </span>
                    <span className="block font-jp text-sm opacity-70">{it.ja}</span>
                    {it.note && <span className="block text-xs opacity-60">{it.note}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs opacity-60">AI reading of a photo may contain mistakes — check prices and allergens with staff.</p>
        </Card>
      )}
    </div>
  );
}

function Phrasebook({ onShow, onSave, isSaved }: { onShow: (s: { ja: string; en?: string; sub?: string }) => void; onSave: (p: Phrase) => void; isSaved: (p: { ja: string }) => boolean }) {
  const [cat, setCat] = useState(PHRASE_CATEGORIES[0]);
  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {PHRASE_CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-2 text-sm font-bold ${cat === c ? 'bg-hinomaru text-white' : 'bg-washi-100 dark:bg-sumi-700'}`}>
            {c}
          </button>
        ))}
      </div>
      <p className="text-xs text-sumi/60 dark:text-washi/60">Built in — works offline. Tap a phrase to show it full-screen.</p>
      {PHRASES.filter((p) => p.category === cat).map((p) => (
        <PhraseRow key={p.id} p={p} onShow={onShow} onSave={onSave} saved={isSaved(p)} />
      ))}
    </div>
  );
}

function PhraseRow({ p, onShow, onSave, saved }: { p: Phrase; onShow: (s: { ja: string; en?: string; sub?: string }) => void; onSave: (p: Phrase) => void; saved: boolean }) {
  return (
    <div className="flex items-stretch gap-2 rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600">
      <button className="min-w-0 flex-1 p-3 text-left" onClick={() => onShow({ ja: p.ja, en: p.en, sub: p.romaji })}>
        <span className="block font-semibold">{p.en}</span>
        <span className="block font-jp text-lg">{p.ja}</span>
        <span className="block text-xs opacity-60">{p.romaji}</span>
      </button>
      <div className="flex flex-col border-l border-washi-200 dark:border-sumi-600">
        <button aria-label="Play pronunciation" onClick={() => speak(p.ja, 'ja-JP')} className="flex-1 px-4 text-xl">
          🔊
        </button>
        <button aria-label={saved ? 'Remove from saved' : 'Save phrase'} onClick={() => onSave(p)} className="flex-1 px-4 text-xl text-hinomaru">
          {saved ? '★' : '☆'}
        </button>
      </div>
    </div>
  );
}
