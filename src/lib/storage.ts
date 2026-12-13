// On-device persistence. IndexedDB (via idb-keyval) with a localStorage
// fallback for browsers / embedded previews where IndexedDB is blocked.
// Nothing here is sent to any server.
import { get, set, del, createStore, type UseStore } from 'idb-keyval';
import { useCallback, useEffect, useRef, useState } from 'react';

let store: UseStore | null = null;
let idbOk = true;
try {
  if (typeof indexedDB === 'undefined') idbOk = false;
  else store = createStore('japanstep', 'kv');
} catch {
  idbOk = false;
}

const mem = new Map<string, unknown>();

function lsGet<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem('js:' + key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return mem.get(key) as T | undefined;
  }
}
function lsSet(key: string, v: unknown) {
  try {
    localStorage.setItem('js:' + key, JSON.stringify(v));
  } catch {
    mem.set(key, v);
  }
}

export async function load<T>(key: string): Promise<T | undefined> {
  if (idbOk && store) {
    try {
      return (await get(key, store)) as T | undefined;
    } catch {
      idbOk = false;
    }
  }
  return lsGet<T>(key);
}

export async function save<T>(key: string, value: T): Promise<void> {
  if (idbOk && store) {
    try {
      await set(key, value, store);
      return;
    } catch {
      idbOk = false;
    }
  }
  lsSet(key, value);
}

export async function remove(key: string): Promise<void> {
  if (idbOk && store) {
    try {
      await del(key, store);
      return;
    } catch {
      idbOk = false;
    }
  }
  try {
    localStorage.removeItem('js:' + key);
  } catch {
    mem.delete(key);
  }
}

// --- tiny pub/sub so several components using the same key stay in sync ---
const listeners = new Map<string, Set<(v: unknown) => void>>();
const cache = new Map<string, unknown>();

function emit(key: string, v: unknown) {
  cache.set(key, v);
  listeners.get(key)?.forEach((fn) => fn(v));
}

/**
 * React state persisted on-device. Returns [value, setValue, loaded].
 * Works offline; survives reloads; shared between components.
 */
export function useStored<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(() => (cache.has(key) ? (cache.get(key) as T) : initial));
  const [loaded, setLoaded] = useState(cache.has(key));
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    let alive = true;
    const fn = (v: unknown) => alive && setValue(v as T);
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(fn);
    if (!cache.has(key)) {
      load<T>(key).then((v) => {
        if (!alive) return;
        if (v !== undefined) emit(key, v);
        else cache.set(key, valueRef.current);
        setLoaded(true);
      });
    }
    return () => {
      alive = false;
      listeners.get(key)?.delete(fn);
    };
  }, [key]);

  const update = useCallback(
    (v: T | ((prev: T) => T)) => {
      const prev = (cache.has(key) ? cache.get(key) : valueRef.current) as T;
      const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v;
      emit(key, next);
      void save(key, next);
    },
    [key],
  );

  return [value, update, loaded];
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
