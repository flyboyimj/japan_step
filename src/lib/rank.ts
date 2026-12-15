import type { Place } from './types';

export type SortMode = 'top' | 'near' | 'popular';
export const SORTS: { id: SortMode; label: string }[] = [
  { id: 'top', label: '⭐ Top rated' },
  { id: 'popular', label: '🔥 Most reviewed' },
  { id: 'near', label: '📍 Nearest' },
];

/** Top rated uses a weighted rating, so a 5.0 from 3 reviews doesn't beat a 4.6 from 20,000. */
export function rankPlaces(list: Place[], mode: SortMode): Place[] {
  const m = 200;
  const rated = list.filter((p) => p.rating != null);
  const C = rated.length ? rated.reduce((a, p) => a + (p.rating ?? 0), 0) / rated.length : 4;
  const score = (p: Place) => {
    const v = p.ratingCount ?? 0;
    const r = p.rating ?? C;
    return (v / (v + m)) * r + (m / (v + m)) * C;
  };
  const d = (p: Place) => p.distanceM ?? 1e9;
  const s = [...list];
  if (mode === 'near') return s.sort((a, b) => d(a) - d(b));
  if (mode === 'popular') return s.sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0) || d(a) - d(b));
  return s.sort((a, b) => score(b) - score(a) || d(a) - d(b));
}

