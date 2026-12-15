// Shared domain types for JapanStep.

export type LatLng = { lat: number; lng: number };

/** Where a piece of information came from. Drives the trust badges in the UI. */
export type Provenance =
  | 'live' // returned by a configured live API on this request
  | 'reference' // curated, researched reference data shipped with the app (not live)
  | 'demo' // simulated demonstration data, never real directions
  | 'estimate' // computed by the app (e.g. straight-line walking estimate)
  | 'cached'; // saved on device earlier; may be outdated

export type RoutePreference =
  | 'easiest'
  | 'fastest'
  | 'cheapest'
  | 'fewest_transfers'
  | 'least_walking'
  | 'luggage'
  | 'wheelchair'
  | 'taxi'
  | 'walking';

/** Field that may or may not be verified. `null` value = unknown. */
export type Maybe<T> = { value: T | null; verified: boolean; note?: string };

export interface StationRef {
  en: string;
  ja: string;
  code?: string; // station number e.g. JY20
  coord?: LatLng;
}

export interface LineRef {
  name: string; // English line name
  ja?: string;
  color: string; // hex
  symbol?: string; // e.g. "JY"
  operator?: string;
}

export type StepKind =
  | 'walk'
  | 'enter_station'
  | 'ticket'
  | 'find_platform'
  | 'board'
  | 'ride'
  | 'transfer'
  | 'exit_station'
  | 'arrive'
  | 'taxi'
  | 'bus'
  | 'info';

export interface JourneyStep {
  id: string;
  kind: StepKind;
  title: string; // short imperative headline
  detail: string; // 1-3 sentence instruction
  /** Plain sentence the app speaks aloud. */
  speak?: string;
  station?: StationRef;
  toStation?: StationRef;
  line?: LineRef;
  platform?: Maybe<string>;
  direction?: Maybe<string>; // "toward Chiba" etc.
  trainType?: Maybe<string>;
  departTime?: Maybe<string>;
  arriveTime?: Maybe<string>;
  stops?: Maybe<number>;
  exit?: Maybe<string>;
  /** Original Japanese exit name, to match station signs. */
  exitJa?: string;
  ticket?: string;
  icCard?: Maybe<boolean>;
  signs?: { en: string; ja: string }[]; // signs to look for
  durationMin?: number;
  distanceM?: number;
  /** Japanese phrase helpful at this step (to show staff). */
  phrase?: { en: string; ja: string; romaji: string };
  coord?: LatLng;
}

export interface JourneyOption {
  id: string;
  label: string; // "JR Chuo-Sobu Line (direct)"
  summary: string;
  provenance: Provenance;
  sourceNote: string; // human-readable explanation of where data came from
  mode: 'transit' | 'taxi' | 'walk' | 'bus' | 'mixed';
  durationMin: Maybe<number>;
  fareJpy: Maybe<number>;
  walkM: Maybe<number>;
  transfers: Maybe<number>;
  luggageScore: number; // 1-5 (5 = best with big suitcase)
  stepFree: Maybe<boolean>; // wheelchair accessible end-to-end
  tags: RoutePreference[];
  steps: JourneyStep[];
  lines?: LineRef[];
  from: { name: string; coord?: LatLng };
  to: { name: string; coord?: LatLng };
  externalLinks?: { label: string; url: string }[];
  /** Real street route or station-to-station line for the map, when known. */
  path?: LatLng[];
  fetchedAt: string; // ISO
}

export interface Place {
  id: string;
  name: string;
  nameJa?: string;
  category: string;
  coord: LatLng;
  address?: string;
  addressJa?: string;
  distanceM?: number;
  rating?: number;
  ratingCount?: number;
  priceLevel?: string;
  openNow?: boolean | null;
  hours?: string[];
  englishFriendly?: boolean | null;
  payment?: string[];
  photoUrl?: string;
  mapsUrl?: string;
  provenance: Provenance;
}

export interface Accommodation {
  id: string;
  name: string;
  type: 'hotel' | 'airbnb' | 'residence' | 'other';
  addressEn: string;
  addressJa: string;
  checkIn?: string;
  checkOut?: string;
  phone?: string;
  email?: string;
  reservation?: string;
  nearestStation?: string;
  notes?: string;
  coord?: LatLng;
  isPrimary?: boolean;
  updatedAt: string;
}

export interface Phrase {
  id: string;
  en: string;
  ja: string;
  romaji: string;
  category: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amountJpy: number;
  category: 'food' | 'transport' | 'lodging' | 'shopping' | 'sightseeing' | 'other';
  note?: string;
}

export interface TripItem {
  id: string;
  time?: string;
  title: string;
  kind: 'place' | 'restaurant' | 'transport' | 'note' | 'shopping';
  coord?: LatLng;
  area?: string;
  done?: boolean;
  notes?: string;
}

export interface TripDay {
  id: string;
  date: string;
  city?: string;
  items: TripItem[];
}

export interface Trip {
  name: string;
  startDate?: string;
  endDate?: string;
  flights: { id: string; label: string; flightNo?: string; date?: string; time?: string; airport?: string; terminal?: string }[];
  days: TripDay[];
  budgetJpy?: number;
  shoppingList: { id: string; text: string; done: boolean }[];
  savedDestinations: { id: string; name: string; coord?: LatLng; note?: string }[];
  notes: string;
  interests: string[];
}
