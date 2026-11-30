import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DemoBadge, GlassCard, GhostButton, LeftRail, LiveBadge, PaperPlane, PrimaryButton, SuitcaseFill, TopTabs } from '@/components/ui';
import { demoPhotoSource } from '@/lib/photos';
import { useApp } from '@/lib/store';
import { palette, radii, shadows, type, useResponsive } from '@/lib/theme';
import { daysUntil, packProgress, packedCount, tripDays, TRIP_TYPE_LABEL } from '@/lib/types';
import type { Trip } from '@/lib/types';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function TripCard({ trip, onOpen, onPack }: { trip: Trip; onOpen: () => void; onPack: () => void }) {
  const progress = packProgress(trip);
  const days = daysUntil(trip.startDate);
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" style={styles.tripCard}>
      <View style={styles.tripTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.tripDest}>{trip.destination}</Text>
          <Text style={styles.tripMeta}>
            {TRIP_TYPE_LABEL[trip.tripType]} · {tripDays(trip.startDate, trip.endDate)} days · {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
          </Text>
          <Text style={styles.tripMeta}>
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
            {days != null && days >= 0 ? ` · in ${days} ${days === 1 ? 'day' : 'days'}` : days != null ? ' · trip started' : ''}
          </Text>
        </View>
        {trip.source === 'live' ? <LiveBadge /> : <DemoBadge />}
      </View>
      <View style={styles.tripProgress}>
        <SuitcaseFill progress={progress} />
        <Text style={styles.tripProgressText}>
          {packedCount(trip)}/{trip.items.length} packed · {progress}%
        </Text>
      </View>
      <View style={styles.tripActions}>
        <PrimaryButton label="Pack" onPress={onPack} />
        <GhostButton label="Details" onPress={onOpen} />
      </View>
    </Pressable>
  );
}

export default function TripsScreen() {
  const router = useRouter();
  const { upcomingTrips, nextTrip, daysToNextTrip, history, showDemoData } = useApp();
  const { pad, contentMaxWidth, twoPane, breakpoint } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const plane = useSharedValue(0);
  const planeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: plane.value * 120 },
      { translateY: -Math.sin(plane.value * Math.PI) * 10 },
    ],
  }));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Paper plane flies across and loops while the list refreshes.
    plane.value = withSpring(1, { damping: 12, stiffness: 120 }, () => {
      plane.value = 0;
    });
    setTimeout(() => setRefreshing(false), 900);
  }, [plane]);

  const hero = demoPhotoSource('suitcase-hero');
  const nextProgress = nextTrip ? packProgress(nextTrip) : 0;

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.teal} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>PACKPAL · YOUR TRAVEL DESK</Text>
          <Text style={styles.display}>Never forget{'\n'}a thing.</Text>
        </View>
        {Platform.OS === 'web' ? (
          <Pressable onPress={onRefresh} accessibilityRole="button" style={styles.refreshBtn}>
            <Animated.Text style={[styles.refreshIcon, planeStyle]}>✈</Animated.Text>
            <Text style={styles.refreshLabel}>Refresh</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.planeRow}>
        <PaperPlane active={refreshing} />
        <Text style={styles.planeHint}>{refreshing ? 'Paper plane away — checking your lists…' : 'Pull to refresh, the plane flies.'}</Text>
      </View>

      {breakpoint === 'compact' ? <TopTabs current="/" /> : null}

      {/* Next-trip countdown + suitcase fill */}
      {nextTrip ? (
        <GlassCard style={styles.heroCard} tint="light">
          <View style={styles.heroTop}>
            <View style={styles.heroStats}>
              <Text style={styles.bigNumber}>
                {daysToNextTrip == null ? '—' : daysToNextTrip}
              </Text>
              <Text style={styles.bigLabel}>{daysToNextTrip === 1 ? 'day to go' : 'days to go'}</Text>
              <Text style={styles.nextTrip}>
                {nextTrip.destination} · {TRIP_TYPE_LABEL[nextTrip.tripType]}
              </Text>
              <Text style={styles.heroMeta}>
                {formatDate(nextTrip.startDate)} – {formatDate(nextTrip.endDate)} · {nextTrip.travelers} {nextTrip.travelers === 1 ? 'traveler' : 'travelers'}
              </Text>
            </View>
            <View style={styles.heroFill}>
              <Text style={styles.fillPct}>{nextProgress}%</Text>
              <Text style={styles.fillLabel}>packed</Text>
              <SuitcaseFill progress={nextProgress} />
              <Text style={styles.fillCount}>
                {packedCount(nextTrip)} of {nextTrip.items.length} items in the case
              </Text>
            </View>
          </View>
          <View style={styles.heroActions}>
            <PrimaryButton label="Continue packing" onPress={() => router.push(`/pack/${nextTrip.id}`)} />
          </View>
        </GlassCard>
      ) : (
        <GlassCard style={styles.heroCard} tint="light">
          <Text style={styles.nextTrip}>No trip on the desk yet.</Text>
          <Text style={styles.heroMeta}>Start a trip below and PackPal builds the list for you.</Text>
        </GlassCard>
      )}

      {/* Hero photo */}
      {hero ? (
        <View style={[styles.photoCard, shadows.card]}>
          <Image source={hero} style={styles.photo} resizeMode="cover" />
          <View style={styles.photoCaption}>
            <Text style={styles.photoCaptionText}>The packing table — everything in its place before you leave.</Text>
          </View>
        </View>
      ) : null}

      {/* Category quick chips */}
      <Text style={styles.sectionTitle}>Pack by category</Text>
      <View style={styles.chipRow}>
        {['Essentials', 'Clothes', 'Toiletries', 'Tech', 'Documents', 'Extras'].map((c) => (
          <Pressable
            key={c}
            onPress={() => {
              if (nextTrip) router.push(`/pack/${nextTrip.id}`);
            }}
            accessibilityRole="button"
            style={styles.quickChip}
          >
            <Text style={styles.quickChipText}>{c}</Text>
          </Pressable>
        ))}
      </View>

      {/* Trip cards */}
      <Text style={styles.sectionTitle}>Your trips</Text>
      {twoPane ? (
        <View style={styles.twoPane}>
          {upcomingTrips.map((t) => (
            <View key={t.id} style={styles.pane}>
              <TripCard trip={t} onOpen={() => router.push(`/trip/${t.id}`)} onPack={() => router.push(`/pack/${t.id}`)} />
            </View>
          ))}
        </View>
      ) : (
        upcomingTrips.map((t) => (
          <TripCard key={t.id} trip={t} onOpen={() => router.push(`/trip/${t.id}`)} onPack={() => router.push(`/pack/${t.id}`)} />
        ))
      )}
      {upcomingTrips.length === 0 ? (
        <Text style={styles.emptyText}>No trips yet — plan your first one below.</Text>
      ) : null}
      {showDemoData ? (
        <Text style={styles.demoNote}>Demo trips are labelled DEMO. Clear them in Settings any time.</Text>
      ) : null}

      <View style={styles.newCta}>
        <PrimaryButton label="+ Plan a new trip" onPress={() => router.push('/new')} />
      </View>

      {/* History */}
      <Text style={styles.sectionTitle}>Recent activity</Text>
      {history.length === 0 ? (
        <Text style={styles.emptyText}>Nothing yet — your packing activity will show up here.</Text>
      ) : (
        history.slice(0, 5).map((h) => (
          <View key={h.id} style={styles.historyRow}>
            <Text style={styles.historyDot}>✈</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.historyTitle}>{h.title}</Text>
              <Text style={styles.historyMeta}>{new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
            </View>
            {h.tripId ? (
              <Pressable onPress={() => router.push(`/pack/${h.tripId}`)} accessibilityRole="button">
                <Text style={styles.historyReuse}>Open →</Text>
              </Pressable>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );

  if (twoPane) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.wideRow}>
          <LeftRail current="/" />
          <View style={styles.wideMain}>{content}</View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  wideRow: { flex: 1, flexDirection: 'row' },
  wideMain: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kicker: { ...type.label, color: palette.teal, textTransform: 'uppercase' },
  display: { ...type.displayWide, color: palette.ink, marginTop: 4 },
  refreshBtn: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  refreshIcon: { fontSize: 22, color: palette.coral },
  refreshLabel: { fontSize: 11, fontWeight: '700', color: palette.inkSoft },
  planeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, minHeight: 32 },
  planeHint: { ...type.caption, color: palette.inkLight },
  heroCard: { marginTop: 14 },
  heroTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  heroStats: { flex: 1, minWidth: 150 },
  heroFill: { flex: 1, minWidth: 150 },
  bigNumber: { fontFamily: 'ZillaSlab_700Bold', fontSize: 64, lineHeight: 66, color: palette.teal },
  bigLabel: { ...type.caption, color: palette.inkLight, textTransform: 'uppercase' },
  nextTrip: { ...type.subtitle, color: palette.ink, marginTop: 10 },
  heroMeta: { ...type.body, color: palette.inkSoft },
  fillPct: { fontFamily: 'ZillaSlab_700Bold', fontSize: 34, color: palette.ink },
  fillLabel: { ...type.caption, color: palette.inkLight, textTransform: 'uppercase' },
  fillCount: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  heroActions: { marginTop: 16 },
  photoCard: { backgroundColor: palette.surface, borderRadius: radii.card, overflow: 'hidden', marginTop: 18 },
  photo: { width: '100%', height: 190 },
  photoCaption: { padding: 14 },
  photoCaptionText: { ...type.body, color: palette.inkSoft },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 26, marginBottom: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: {
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  quickChipText: { fontSize: 14, fontWeight: '700', color: palette.ink },
  tripCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  tripTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tripDest: { ...type.title, color: palette.ink },
  tripMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  tripProgress: { marginTop: 14, gap: 6 },
  tripProgressText: { ...type.caption, color: palette.inkSoft },
  tripActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  twoPane: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  pane: { flex: 1, minWidth: 280 },
  emptyText: { ...type.body, color: palette.inkSoft },
  demoNote: { ...type.caption, color: palette.inkLight, marginTop: 8 },
  newCta: { marginTop: 18 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 12,
  },
  historyDot: { fontSize: 16, color: palette.coral },
  historyTitle: { ...type.subtitle, color: palette.ink },
  historyMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  historyReuse: { ...type.bodyStrong, color: palette.teal },
});
