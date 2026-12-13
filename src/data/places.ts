// Nearby-place categories and the DEMO generator used when the Google
// Places key is not configured. Demo places are fictional and labelled so.
import type { LatLng, Place } from '../lib/types';
import { haversineM } from '../lib/geo';

export interface Category {
  id: string;
  label: string;
  icon: string;
  googleType?: string; // Places API (New) includedType
  query?: string; // text search fallback
}

export const CATEGORIES: Category[] = [
  { id: 'restaurant', label: 'Restaurants', icon: '🍽️', googleType: 'restaurant' },
  { id: 'ramen', label: 'Ramen', icon: '🍜', googleType: 'ramen_restaurant' },
  { id: 'sushi', label: 'Sushi', icon: '🍣', googleType: 'sushi_restaurant' },
  { id: 'cafe', label: 'Coffee', icon: '☕', googleType: 'cafe' },
  { id: 'konbini', label: 'Convenience stores', icon: '🏪', googleType: 'convenience_store' },
  { id: 'pharmacy', label: 'Pharmacies', icon: '💊', googleType: 'pharmacy' },
  { id: 'mall', label: 'Shopping malls', icon: '🛍️', googleType: 'shopping_mall' },
  { id: 'clothing', label: 'Clothing', icon: '👕', googleType: 'clothing_store' },
  { id: 'attraction', label: 'Things to do', icon: '🏯', googleType: 'tourist_attraction' },
  { id: 'bar', label: 'Bars & lounges', icon: '🍸', googleType: 'bar' },
  { id: 'nightlife', label: 'Nightlife', icon: '🌃', googleType: 'night_club', query: 'night club' },
  { id: 'restroom', label: 'Restrooms', icon: '🚻', googleType: 'public_bathroom', query: 'public restroom' },
  { id: 'atm', label: 'ATMs', icon: '🏧', googleType: 'atm', query: '7-Eleven ATM foreign card' },
  { id: 'hospital', label: 'Hospitals', icon: '🏥', googleType: 'hospital' },
  { id: 'police', label: 'Police', icon: '👮', googleType: 'police', query: 'koban police box' },
  { id: 'station', label: 'Train stations', icon: '🚉', googleType: 'train_station' },
  { id: 'lockers', label: 'Luggage lockers', icon: '🧳', query: 'coin lockers luggage storage' },
  { id: 'exchange', label: 'Currency exchange', icon: '💱', query: 'currency exchange' },
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);

// Deterministic pseudo-random so demo results don't jump around.
function rng(seed: number) {
  let s = seed % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function demoPlaces(categoryId: string, near: LatLng): Place[] {
  const cat = categoryById(categoryId) ?? CATEGORIES[0];
  const r = rng(Math.floor((near.lat + near.lng) * 1000) + categoryId.length * 97);
  const out: Place[] = [];
  for (let i = 0; i < 6; i++) {
    const coord = { lat: near.lat + (r() - 0.5) * 0.012, lng: near.lng + (r() - 0.5) * 0.014 };
    out.push({
      id: `demo-${categoryId}-${i}`,
      name: `DEMO sample ${String.fromCharCode(65 + i)} (${cat.label.toLowerCase()})`,
      category: cat.label,
      coord,
      distanceM: Math.round(haversineM(near, coord)),
      rating: Math.round((3.4 + r() * 1.5) * 10) / 10,
      ratingCount: Math.floor(r() * 900) + 12,
      priceLevel: ['¥', '¥¥', '¥¥¥'][Math.floor(r() * 3)],
      openNow: r() > 0.25,
      englishFriendly: r() > 0.5,
      payment: r() > 0.4 ? ['Cash', 'Credit card', 'IC card'] : ['Cash only'],
      provenance: 'demo',
    });
  }
  return out.sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
}
