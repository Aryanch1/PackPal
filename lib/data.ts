import { generatePackList } from './demoPack';
import type { PackItem, PackTemplate, Trip } from './types';

let seq = 0;
function itemId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

/** Turn demo-generator output into stored items, with a few pre-packed. */
function buildItems(
  destination: string,
  tripType: Trip['tripType'],
  days: number,
  travelers: number,
  weather: Trip['weather'],
  packedEvery: number,
): PackItem[] {
  const generated = generatePackList({ destination, tripType, days, travelers, weather });
  return generated.map((g, i) => ({
    ...g,
    id: itemId('demo-item'),
    packed: packedEvery > 0 && i % packedEvery === 0,
  }));
}

function demoTrip(
  id: string,
  destination: string,
  tripType: Trip['tripType'],
  startDate: string,
  endDate: string,
  travelers: number,
  weather: Trip['weather'],
  packedEvery: number,
): Trip {
  const days =
    Math.max(1, Math.round((new Date(`${endDate}T12:00:00`).getTime() - new Date(`${startDate}T12:00:00`).getTime()) / 86400000) + 1);
  return {
    id,
    destination,
    tripType,
    startDate,
    endDate,
    travelers,
    weather,
    items: buildItems(destination, tripType, days, travelers, weather, packedEvery),
    source: 'demo',
    isDemo: true,
    createdAt: Date.now() - 86400000,
  };
}

/** Seeded demo trips, clearly labelled DEMO, clearable from Settings. */
export const DEMO_TRIPS: Trip[] = [
  demoTrip('demo-trip-goa', 'Goa', 'beach', '2026-12-18', '2026-12-20', 2, 'hot', 5),
  demoTrip('demo-trip-nyc', 'New York', 'business', '2026-12-11', '2026-12-14', 1, 'cold', 3),
];

export function seedTemplates(): PackTemplate[] {
  const beach = generatePackList({ destination: '', tripType: 'beach', days: 3, travelers: 2, weather: 'hot' });
  const business = generatePackList({ destination: '', tripType: 'business', days: 3, travelers: 1, weather: 'mild' });
  return [
    {
      id: 'demo-template-beach',
      name: 'Beach weekend',
      tripType: 'beach',
      items: beach.map((g) => ({ ...g, id: itemId('demo-tpl-item'), packed: false })),
      isDemo: true,
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'demo-template-business',
      name: 'Business 3 day',
      tripType: 'business',
      items: business.map((g) => ({ ...g, id: itemId('demo-tpl-item'), packed: false })),
      isDemo: true,
      createdAt: Date.now() - 86400000,
    },
  ];
}
