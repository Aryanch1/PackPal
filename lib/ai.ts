import { Platform } from 'react-native';

import { API_BASE, API_BASE_DEFAULT } from './config';
import { generatePackList, type DemoPackItem, type PackInput } from './demoPack';
import type { PackCategory } from './types';

/**
 * PackPal backend client. The Python serverless endpoint serves
 * POST /api/pack. When it does not answer — no deployment yet, no
 * network — every call falls back to the on-device demo generator and
 * the list is labelled DEMO, so the app is always useful and never
 * presents demo output as live.
 */

function baseUrl(): string {
  if (API_BASE) return API_BASE;
  if (Platform.OS === 'web') return '';
  return API_BASE_DEFAULT;
}

async function postJson<T>(path: string, body: unknown, timeoutMs = 8000): Promise<T | null> {
  const url = `${baseUrl()}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface PackResult {
  items: DemoPackItem[];
  source: 'live' | 'demo';
}

const VALID_CATEGORIES: PackCategory[] = ['Essentials', 'Clothes', 'Toiletries', 'Tech', 'Documents', 'Extras'];

interface BackendPack {
  items?: { name?: string; category?: string; qty?: number; why?: string }[];
  source?: string;
}

export async function packRemote(input: PackInput): Promise<PackResult> {
  const live = await postJson<BackendPack>('/api/pack', {
    destination: input.destination,
    tripType: input.tripType,
    days: input.days,
    travelers: input.travelers,
    weather: input.weather,
  });
  if (live && Array.isArray(live.items) && live.items.length >= 8) {
    const items: DemoPackItem[] = live.items
      .filter((i) => typeof i.name === 'string' && i.name.trim())
      .map((i) => ({
        name: i.name!.trim(),
        category: (VALID_CATEGORIES.includes(i.category as PackCategory) ? i.category : 'Extras') as PackCategory,
        qty: typeof i.qty === 'number' && i.qty > 0 ? Math.floor(i.qty) : 1,
        why: typeof i.why === 'string' && i.why.trim() ? i.why.trim() : 'On the list so it is not forgotten.',
        isDemo: false,
      }));
    if (items.length >= 8) return { items, source: 'live' };
  }
  return { items: generatePackList(input), source: 'demo' };
}

/** True when the backend answers its health check. */
export async function backendAlive(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${baseUrl()}/api/pack`, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    // The endpoint answers 405 to GET when it is up; any HTTP answer means alive.
    return res.status === 405 || res.ok;
  } catch {
    return false;
  }
}
