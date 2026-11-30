/** PackPal types — trips, packing items, templates, history, profile. */

export type TripType = 'beach' | 'business' | 'city' | 'mountain' | 'family';

export const TRIP_TYPES: { id: TripType; label: string; blurb: string }[] = [
  { id: 'beach', label: 'Beach', blurb: 'Sun, sand and swim' },
  { id: 'business', label: 'Business', blurb: 'Meetings and smart dress' },
  { id: 'city', label: 'City', blurb: 'Walking, eating, exploring' },
  { id: 'mountain', label: 'Mountain', blurb: 'Trails, layers and cold' },
  { id: 'family', label: 'Family', blurb: 'Kids, snacks and spares' },
];

export const TRIP_TYPE_LABEL: Record<TripType, string> = {
  beach: 'Beach',
  business: 'Business',
  city: 'City',
  mountain: 'Mountain',
  family: 'Family',
};

export type WeatherVibe = 'hot' | 'mild' | 'cold' | 'rainy';

export const WEATHER_VIBES: { id: WeatherVibe; label: string }[] = [
  { id: 'hot', label: 'Hot' },
  { id: 'mild', label: 'Mild' },
  { id: 'cold', label: 'Cold' },
  { id: 'rainy', label: 'Rainy' },
];

export type PackCategory = 'Essentials' | 'Clothes' | 'Toiletries' | 'Tech' | 'Documents' | 'Extras';

export const PACK_CATEGORIES: PackCategory[] = [
  'Essentials',
  'Clothes',
  'Toiletries',
  'Tech',
  'Documents',
  'Extras',
];

export interface PackItem {
  id: string;
  name: string;
  category: PackCategory;
  /** How many to pack (e.g. 3 shirts). */
  qty: number;
  /** One short line on why this is on the list. */
  why: string;
  packed: boolean;
  /** True when the item came from the demo generator or a seeded demo trip. */
  isDemo: boolean;
}

export interface Trip {
  id: string;
  destination: string;
  tripType: TripType;
  /** ISO date, e.g. 2026-12-18. */
  startDate: string;
  /** ISO date, e.g. 2026-12-21. */
  endDate: string;
  travelers: number;
  weather: WeatherVibe;
  items: PackItem[];
  /** 'live' when the list came from the server, 'demo' from the on-device generator. */
  source: 'live' | 'demo';
  isDemo: boolean;
  createdAt: number;
}

export interface PackTemplate {
  id: string;
  name: string;
  tripType: TripType;
  items: PackItem[];
  isDemo: boolean;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  at: number;
  kind: 'generate' | 'pack' | 'template' | 'reuse';
  title: string;
  tripId: string | null;
}

export interface UserProfile {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  provider: string | null;
}

/** Days between two ISO dates, at least 1. */
export function tripDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T12:00:00`).getTime();
  const end = new Date(`${endDate}T12:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1);
}

/** Days from today until the trip starts (negative when it already started). */
export function daysUntil(startDate: string): number | null {
  const start = new Date(`${startDate}T12:00:00`).getTime();
  if (Number.isNaN(start)) return null;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((start - today.getTime()) / (24 * 60 * 60 * 1000));
}

export function packedCount(trip: Trip): number {
  return trip.items.filter((i) => i.packed).length;
}

export function packProgress(trip: Trip): number {
  if (trip.items.length === 0) return 0;
  return Math.round((packedCount(trip) / trip.items.length) * 100);
}
