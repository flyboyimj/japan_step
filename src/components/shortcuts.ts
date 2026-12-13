import type { ShortcutId } from '../lib/settings';

export const SHORTCUTS: Record<ShortcutId, { label: string; icon: string; to: string; tone?: 'red' | 'dark' }> = {
  navigate: { label: 'Navigate Somewhere', icon: '🧭', to: '/go', tone: 'red' },
  home: { label: 'Take Me Home / Hotel', icon: '🏨', to: '/take-me-home', tone: 'dark' },
  trains: { label: 'Trains & Subway', icon: '🚆', to: '/trains' },
  airport: { label: 'Airport Transport', icon: '✈️', to: '/airport' },
  translate: { label: 'Translate', icon: '文', to: '/translate' },
  restaurants: { label: 'Restaurants', icon: '🍜', to: '/nearby/restaurant' },
  shopping: { label: 'Shopping', icon: '🛍️', to: '/nearby/mall' },
  todo: { label: 'Things to Do', icon: '🏯', to: '/nearby/attraction' },
  nightlife: { label: 'Nightlife', icon: '🌃', to: '/nearby/nightlife' },
  konbini: { label: 'Convenience Stores', icon: '🏪', to: '/nearby/konbini' },
  pharmacy: { label: 'Pharmacies', icon: '💊', to: '/nearby/pharmacy' },
  restroom: { label: 'Restrooms', icon: '🚻', to: '/nearby/restroom' },
  atm: { label: 'ATMs', icon: '🏧', to: '/nearby/atm' },
  emergency: { label: 'Emergency', icon: '🆘', to: '/emergency', tone: 'red' },
  trip: { label: 'My Trip', icon: '🗓️', to: '/trip' },
  concierge: { label: 'Ask Concierge (AI)', icon: '💬', to: '/concierge' },
  money: { label: 'Money & IC Cards', icon: '💴', to: '/money' },
  etiquette: { label: 'Etiquette', icon: '🙇', to: '/etiquette' },
  lockers: { label: 'Luggage Lockers', icon: '🧳', to: '/nearby/lockers' },
  hospital: { label: 'Hospitals', icon: '🏥', to: '/nearby/hospital' },
};
