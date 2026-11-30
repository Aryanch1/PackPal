import { useWindowDimensions } from 'react-native';

/**
 * PackPal design tokens — one consistent system for the whole app.
 *
 * Identity: "travel desk / packing table". Warm sand paper (#F5EFE4) is
 * the ground, deep teal (#0F766E) the ONE strong theme colour, sun coral
 * (#F97316) a small secondary accent used only for highlights (the paper
 * plane, the DEMO badge edge, a packed-item tick), on ink (#1F2A26).
 * Navigation is TOP segmented tabs (Trips | Pack | Templates) — no bottom
 * tab bar — plus a slim left rail on >=840dp. Home leads with a
 * typographic hero ("Never forget a thing.") and a suitcase-fill progress
 * card, not a photo hero. Detail screens are full-screen takeovers with
 * a big teal header banner. Zilla Slab (700/800) is the display face.
 *
 * Deliberately unlike CarCare (app #16): asphalt ink + signal yellow,
 * Barlow Condensed, flat labelled bottom tab bar, gauge-cluster hero.
 */

export const palette = {
  // Warm sand paper — the ground.
  ground: '#F5EFE4',
  groundDeep: '#EFE6D2',
  // Deep teal — the ONE theme colour.
  teal: '#0F766E',
  tealDeep: '#0B5E57',
  tealSoft: '#CCFBF1',
  tealPale: '#F0FDFA',
  // Sun coral — small secondary accent, highlights only.
  coral: '#F97316',
  coralDeep: '#EA580C',
  coralSoft: '#FFEDD5',
  // Ink.
  ink: '#1F2A26',
  inkSoft: '#3A4A44',
  inkLight: '#5B6B64',
  // Status colors.
  ok: '#0F766E',
  okSoft: '#CCFBF1',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  success: '#15803D',
  successSoft: '#DCFCE7',
  // Surfaces.
  body: '#3A4A44',
  muted: '#8A9A92',
  line: 'rgba(31, 42, 38, 0.12)',
  surface: '#FFFFFF',
  glass: 'rgba(255, 255, 255, 0.62)',
  glassStrong: 'rgba(255, 255, 255, 0.88)',
  sheet: 'rgba(255, 255, 255, 0.94)',
  aurora: ['#F5EFE4', '#F0FDFA', '#FFEDD5'] as const,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  card: 30,
  sheet: 38,
  pill: 999,
  input: 24,
} as const;

/**
 * Display typeface — Zilla Slab (bundled via
 * @expo-google-fonts/zilla-slab, loaded in app/_layout.tsx).
 * Used for headlines, screen titles and big numbers; body text stays
 * on the system font.
 */
export const font = {
  display: 'ZillaSlab_700Bold',
  displayHeavy: 'ZillaSlab_700Bold',
  bold: 'ZillaSlab_700Bold',
} as const;

export const type = {
  display: { fontFamily: font.displayHeavy, fontSize: 38, lineHeight: 42, letterSpacing: 0.2 },
  displayWide: { fontFamily: font.displayHeavy, fontSize: 50, lineHeight: 54, letterSpacing: 0.2 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: 0.2 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '700' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.1 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#1F2A26',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  glow: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 8,
  },
  float: {
    shadowColor: '#1F2A26',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export type Breakpoint = 'compact' | 'medium' | 'wide' | 'desktop';

export interface Responsive {
  breakpoint: Breakpoint;
  width: number;
  contentMaxWidth: number;
  pad: number;
  columns: number;
  twoPane: boolean;
  display: typeof type.display | typeof type.displayWide;
}

export function useResponsive(): Responsive {
  const { width } = useWindowDimensions();
  if (width < 600) {
    return { breakpoint: 'compact', width, contentMaxWidth: width, pad: 20, columns: 1, twoPane: false, display: type.display };
  }
  if (width < 840) {
    return { breakpoint: 'medium', width, contentMaxWidth: 640, pad: 28, columns: 1, twoPane: false, display: type.displayWide };
  }
  if (width < 1280) {
    return { breakpoint: 'wide', width, contentMaxWidth: 1024, pad: 32, columns: 2, twoPane: true, display: type.displayWide };
  }
  return { breakpoint: 'desktop', width, contentMaxWidth: 1120, pad: 40, columns: 3, twoPane: true, display: type.displayWide };
}
