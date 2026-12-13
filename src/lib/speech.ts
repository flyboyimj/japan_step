import { useCallback, useEffect, useRef, useState } from 'react';

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2)));
}

/** Speak text aloud with the device's built-in voices (works offline on most phones). */
export function speak(text: string, lang: 'en-US' | 'ja-JP' = 'en-US', rate = 1) {
  if (!canSpeak || !text) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = lang === 'ja-JP' ? Math.min(rate, 0.9) : rate;
  const v = pickVoice(lang);
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking() {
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
