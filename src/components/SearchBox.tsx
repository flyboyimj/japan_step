import { useState } from 'react';
import { useVoiceInput } from '../lib/speech';
import { inputCls } from './ui';

/** Destination input: type, speak, or paste an address / Google Maps link. */
export default function SearchBox({ initial = '', onSubmit, placeholder = 'Where would you like to go?', autoFocus }: { initial?: string; onSubmit: (q: string) => void; placeholder?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState(initial);
  const voice = useVoiceInput((t) => {
    setQ(t);
    onSubmit(t);
  });

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) {
        setQ(t);
        onSubmit(t);
      }
    } catch {
      alertFallback();
    }
  };
  const [pasteHint, setPasteHint] = useState(false);
  const alertFallback = () => setPasteHint(true);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) onSubmit(q.trim());
      }}
      className="space-y-2"
    >
      <div className="relative">
        <input
          value={voice.listening ? voice.interim || 'Listening…' : q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          autoFocus={autoFocus}
          enterKeyHint="go"
          className={`${inputCls} pr-28 text-lg`}
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 gap-1">
          <button
            type="button"
            onClick={voice.listening ? voice.stop : voice.start}
            aria-label={voice.listening ? 'Stop listening' : 'Speak destination'}
            className={`h-11 w-11 rounded-xl text-xl ${voice.listening ? 'bg-hinomaru text-white animate-pulse' : 'bg-washi-100 dark:bg-sumi-700'}`}
          >
            🎤
          </button>
          <button type="submit" aria-label="Search" className="h-11 w-11 rounded-xl bg-hinomaru text-xl text-white">
            ➜
          </button>
        </div>
      </div>
      <div className="flex gap-2 text-sm">
        <button type="button" onClick={paste} className="rounded-full bg-washi-100 dark:bg-sumi-700 px-3 py-2 font-semibold">
          📋 Paste address or Maps link
        </button>
      </div>
      {pasteHint && <p className="text-xs text-sumi/60 dark:text-washi/60">Clipboard access was blocked — long-press the box and choose Paste.</p>}
      {voice.error && <p className="text-xs text-amber-700 dark:text-amber-400">{voice.error}</p>}
    </form>
  );
}
