/** PackPal photos, shipped in the app (assets/suitcase-hero.webp). */
const DEMO_PHOTOS: Record<string, number> = {
  'suitcase-hero': require('../assets/suitcase-hero.webp'),
};

/** Bundled image source for a demo photo key, or null when the file is absent. */
export function demoPhotoSource(photoKey: string): number | null {
  return DEMO_PHOTOS[photoKey] ?? null;
}
