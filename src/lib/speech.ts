import { useCallback, useEffect, useRef, useState } from 'react';

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
const SERVER_TTS = import.meta.env.MODE !== 'static' || !!API_BASE;
let serverTtsBroken = false; // set for this session if the server can't make speech
const audioCache = new Map<string, string>(); // text → blob URL
let current: HTMLAudioElement | null = null;
let currentUtterances: SpeechSynthesisUtterance[] = []; // kept referenced: Chrome drops unreferenced utterances

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.replace('_', '-') === lang) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
}

function voicesReady(): Promise<void> {
  if (!canSpeak || window.speechSynthesis.getVoices().length) return Promise.resolve();
  return new Promise((res) => {
    const done = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', done);
      res();
    };
    window.speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(done, 1200);
  });
}

function toast(msg: string) {
  window.dispatchEvent(new CustomEvent('js:toast', { detail: msg }));
}

/** Built-in phone voice, with workarounds for Chrome/Android quirks. */
async function deviceSpeak(text: string, lang: string, rate: number) {
  if (!canSpeak) {
    toast('Spoken audio is not supported on this browser.');
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  await new Promise((r) => setTimeout(r, 80)); // speaking right after cancel() is often dropped on Android
  await voicesReady();
  const v = pickVoice(lang);
  if (!v && lang === 'ja-JP') toast('No Japanese voice on this phone. Add one in Settings › Text-to-speech, or connect to the internet.');
  // Chrome stops long utterances after ~15 s, so speak sentence by sentence.
  const parts = text.match(/[^。．.!?！？\n]+[。．.!?！？]?/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];
  currentUtterances = parts.map((t) => {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = lang;
    u.rate = lang === 'ja-JP' ? Math.min(rate, 0.9) : rate;
    if (v) u.voice = v;
    return u;
  });
  synth.resume(); // Android Chrome can be stuck "paused"
  currentUtterances.forEach((u) => synth.speak(u));
}

/**
 * Speak text aloud. Plays natural-sounding audio from the JapanStep server when
 * online (works on every phone, even with no Japanese voice installed), and
 * falls back to the phone's built-in voice offline. Phones on silent/vibrate
 * mode may still mute it.
 */
export function speak(text: string, lang: 'en-US' | 'ja-JP' = 'en-US', rate = 1) {
  if (!text) return false;
  stopSpeaking();
  const useServer = SERVER_TTS && !serverTtsBroken && navigator.onLine;
  if (!useServer) {
    void deviceSpeak(text, lang, rate);
    return true;
  }
  // Create the audio element inside the tap so the browser allows playback.
  const audio = new Audio();
  current = audio;
  const key = `${lang}|${text}`;
  (async () => {
    try {
      let url = audioCache.get(key);
      if (!url) {
        const r = await fetch(`${API_BASE}/api/tts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang }), signal: AbortSignal.timeout(12000) });
        if (!r.ok) {
          if (r.status === 501 || r.status === 502 || r.status === 404) serverTtsBroken = true;
          throw new Error(`tts ${r.status}`);
        }
        url = URL.createObjectURL(await r.blob());
        audioCache.set(key, url);
      }
      if (current !== audio) return; // another play started meanwhile
      audio.src = url;
      await audio.play();
    } catch {
      if (current === audio) void deviceSpeak(text, lang, rate);
    }
  })();
  return true;
}

export function stopSpeaking() {
  if (current) {
    current.pause();
    current = null;
  }
  if (canSpeak) window.speechSynthesis.cancel();
}

export function vibrate(pattern: number | number[] = 80) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* iOS Safari has no vibration API */
  }
}

type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const SRClass: (new () => SR) | undefined =
  typeof window !== 'undefined' ? ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => SR) | undefined : undefined;

export const canListen = !!SRClass;

/** Voice input. Microphone permission is requested only when `start()` is called. */
export function useVoiceInput(onFinal: (text: string) => void, lang: 'en-US' | 'ja-JP' = 'en-US') {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);
  const cb = useRef(onFinal);
  cb.current = onFinal;

  useEffect(() => () => recRef.current?.stop(), []);

  const start = useCallback(() => {
    if (!SRClass) {
      setError('Voice input is not supported in this browser. Try Chrome (Android) or Safari (iPhone).');
      return;
    }
    setError(null);
    const rec = new SRClass();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let text = '';
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = true;
      }
      setInterim(text);
      if (final) cb.current(text.trim());
    };
    rec.onerror = (e) => {
      setError(e.error === 'not-allowed' ? 'Microphone permission was denied. You can type instead.' : e.error === 'network' ? 'Voice input needs an internet connection.' : 'Didn\'t catch that — try again.');
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
      setInterim('');
    } catch {
      setError('Could not start the microphone.');
    }
  }, [lang]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, interim, error, start, stop, supported: canListen };
}
