import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { palette, radii, shadows, type } from '@/lib/theme';

/** Two-layer frosted glass: outer view carries background + shadow, inner overflow:hidden view clips the BlurView. A bare BlurView paints a hard white plate on Android. */
export function GlassCard({
  children,
  style,
  tint = 'light',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  tint?: 'light' | 'dark';
}) {
  return (
    <View style={[styles.glassOuter, style]}>
      <View style={styles.glassClip}>
        <BlurView
          intensity={tint === 'dark' ? 40 : 18}
          tint={tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.glassInner}>{children}</View>
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[animated, { opacity: disabled ? 0.55 : 1 }]}>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        disabled={disabled}
        accessibilityRole="button"
      >
        <LinearGradient
          colors={[palette.teal, palette.tealDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.primaryButton, shadows.glow]}
        >
          <Text style={styles.primaryButtonText}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function GhostButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        accessibilityRole="button"
        style={styles.ghostButton}
      >
        <Text style={styles.ghostButtonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={() => {
          scale.value = withSpring(1.12, { damping: 8, stiffness: 400 }, () => {
            scale.value = withSpring(1, { damping: 10, stiffness: 300 });
          });
          onPress();
        }}
        accessibilityRole="button"
        style={[styles.chip, selected ? styles.chipSelected : styles.chipPlain]}
      >
        <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextPlain]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.field}
        placeholderTextColor={palette.muted}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

/** Bouncing-dots loading state — never a frozen button or a stock spinner. */
export function BouncingDots({ color = palette.teal }: { color?: string }) {
  const d1 = useSharedValue(0);
  const d2 = useSharedValue(0);
  const d3 = useSharedValue(0);
  useEffect(() => {
    d1.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d2.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d3.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
  }, [d1, d2, d3]);
  const s1 = useAnimatedStyle(() => ({ transform: [{ translateY: d1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ translateY: d2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ translateY: d3.value }] }));
  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { backgroundColor: color }, s1]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s2]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s3]} />
    </View>
  );
}

export function DemoBadge() {
  return (
    <View style={styles.demoBadge}>
      <Text style={styles.demoBadgeText}>DEMO</Text>
    </View>
  );
}

export function LiveBadge() {
  return (
    <View style={styles.liveBadge}>
      <Text style={styles.liveBadgeText}>LIVE AI</Text>
    </View>
  );
}

/** Suitcase-fill progress bar: a teal fill that grows as items are checked off. */
export function SuitcaseFill({ progress, height = 14 }: { progress: number; height?: number }) {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <View style={[styles.fillTrack, { height }]}>
      <LinearGradient
        colors={[palette.teal, palette.tealDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.fillBar, { width: `${pct}%` }]}
      />
      <Text style={styles.fillPlane}>✈</Text>
    </View>
  );
}

/**
 * The paper-plane refresh motif. While `active` the plane loops across
 * the strip; on web the header refresh button replays the same flight.
 */
export function PaperPlane({ active }: { active: boolean }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (active) {
      x.value = withRepeat(withTiming(1, { duration: 900 }), -1, false);
    } else {
      x.value = withTiming(0, { duration: 300 });
    }
  }, [active, x]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value * 120 },
      { translateY: -Math.sin(x.value * Math.PI) * 10 },
      { rotate: `${x.value * 12 - 6}deg` },
    ],
    opacity: active ? 1 : 0.35,
  }));
  return (
    <Animated.Text style={[styles.plane, style]}>✈</Animated.Text>
  );
}

/** Top segmented tabs (Trips | Pack | Templates) — the app's navigation. */
const TABS = [
  { route: '/', label: 'Trips', icon: '🧳' },
  { route: '/templates', label: 'Templates', icon: '📋' },
  { route: '/settings', label: 'Settings', icon: '⚙️' },
] as const;

export function TopTabs({ current }: { current: string }) {
  const router = useRouter();
  return (
    <View style={styles.topTabs}>
      {TABS.map((tab) => {
        const active = current === tab.route;
        return (
          <Pressable
            key={tab.route}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                router.replace(tab.route as never);
              }
            }}
            accessibilityRole="button"
            style={[styles.topTab, active ? styles.topTabActive : styles.topTabIdle]}
          >
            <Text style={styles.topTabIcon}>{tab.icon}</Text>
            <Text style={[styles.topTabLabel, active ? styles.topTabLabelActive : styles.topTabLabelIdle]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Slim left rail for wide screens (>=840dp): same destinations as TopTabs, vertical. */
export function LeftRail({ current }: { current: string }) {
  const router = useRouter();
  return (
    <View style={styles.rail}>
      <Text style={styles.railMark}>✈</Text>
      <Text style={styles.railWord}>PACKPAL</Text>
      {TABS.map((tab) => {
        const active = current === tab.route;
        return (
          <Pressable
            key={tab.route}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                router.replace(tab.route as never);
              }
            }}
            accessibilityRole="button"
            style={[styles.railItem, active ? styles.railItemActive : undefined]}
          >
            <Text style={styles.railIcon}>{tab.icon}</Text>
            <Text style={[styles.railLabel, active ? styles.railLabelActive : styles.railLabelIdle]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        onPress={() => router.push('/new')}
        accessibilityRole="button"
        style={styles.railNew}
      >
        <Text style={styles.railNewText}>+ New trip</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  glassOuter: {
    borderRadius: radii.card,
    ...shadows.card,
  },
  glassClip: {
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  glassInner: {
    padding: 18,
  },
  primaryButton: {
    borderRadius: radii.pill,
    paddingVertical: 15,
    paddingHorizontal: 26,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ghostButton: {
    borderRadius: radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  ghostButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.ink,
  },
  chip: {
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  chipPlain: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  chipSelected: {
    backgroundColor: palette.teal,
    borderWidth: 1,
    borderColor: palette.teal,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextPlain: { color: palette.ink },
  chipTextSelected: { color: '#FFFFFF' },
  fieldWrap: {
    marginBottom: 14,
  },
  fieldLabel: {
    ...type.label,
    color: palette.inkLight,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  field: {
    backgroundColor: palette.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 18,
    fontSize: 16,
    color: palette.ink,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  demoBadge: {
    backgroundColor: palette.ink,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: palette.coral,
  },
  demoBadgeText: {
    color: palette.coral,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  liveBadge: {
    backgroundColor: palette.teal,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  fillTrack: {
    backgroundColor: palette.groundDeep,
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
  },
  fillBar: {
    height: '100%',
    borderRadius: 999,
  },
  fillPlane: {
    position: 'absolute',
    right: 6,
    top: -4,
    fontSize: 18,
    color: palette.coral,
  },
  plane: {
    fontSize: 26,
    color: palette.coral,
  },
  topTabs: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 4,
    gap: 4,
  },
  topTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  topTabActive: {
    backgroundColor: palette.teal,
  },
  topTabIdle: {
    backgroundColor: 'transparent',
  },
  topTabIcon: { fontSize: 16 },
  topTabLabel: { fontSize: 14, fontWeight: '800' },
  topTabLabelActive: { color: '#FFFFFF' },
  topTabLabelIdle: { color: palette.inkSoft },
  rail: {
    width: 200,
    paddingTop: 28,
    paddingHorizontal: 16,
    gap: 6,
  },
  railMark: { fontSize: 30, color: palette.coral },
  railWord: { ...type.label, color: palette.teal, marginBottom: 18, textTransform: 'uppercase' },
  railItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  railItemActive: { backgroundColor: palette.tealSoft },
  railIcon: { fontSize: 18 },
  railLabel: { fontSize: 15, fontWeight: '700' },
  railLabelActive: { color: palette.tealDeep },
  railLabelIdle: { color: palette.inkSoft },
  railNew: {
    marginTop: 16,
    backgroundColor: palette.teal,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  railNewText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
