import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DemoBadge, GhostButton, LiveBadge, PrimaryButton, SuitcaseFill } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, radii, type, useResponsive } from '@/lib/theme';
import { PACK_CATEGORIES, packProgress, packedCount, tripDays, TRIP_TYPE_LABEL } from '@/lib/types';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TripDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { trips, history, reuseTrip, deleteTrip, saveTemplate } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const trip = trips.find((t) => t.id === params.id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!trip) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}>
          <Text style={styles.display}>Trip not found</Text>
          <Text style={styles.body}>This trip may have been deleted. Your other trips are still on the desk.</Text>
          <View style={{ height: 16 }} />
          <PrimaryButton label="Back to trips" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const progress = packProgress(trip);
  const tripHistory = history.filter((h) => h.tripId === trip.id);
  const byCategory = PACK_CATEGORIES.map((c) => ({
    category: c,
    total: trip.items.filter((i) => i.category === c).length,
    packed: trip.items.filter((i) => i.category === c && i.packed).length,
  })).filter((c) => c.total > 0);

  const reuse = () => {
    const copy = reuseTrip(trip.id);
    if (copy) router.replace(`/pack/${copy.id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Trips" onPress={() => router.replace('/')} />
        <View style={styles.banner}>
          <View style={styles.bannerTop}>
            <Text style={styles.bannerDest}>{trip.destination}</Text>
            {trip.source === 'live' ? <LiveBadge /> : <DemoBadge />}
          </View>
          <Text style={styles.bannerMeta}>
            {TRIP_TYPE_LABEL[trip.tripType]} · {tripDays(trip.startDate, trip.endDate)} days · {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
          </Text>
          <Text style={styles.bannerMeta}>
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)} · {trip.weather} weather
          </Text>
          {trip.isDemo ? (
            <Text style={styles.demoNote}>Seeded demo trip — clear it in Settings any time.</Text>
          ) : null}
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <Text style={styles.bigNumber}>{progress}%</Text>
            <Text style={styles.bigLabel}>packed</Text>
          </View>
          <SuitcaseFill progress={progress} />
          <Text style={styles.progressText}>
            {packedCount(trip)} of {trip.items.length} items in the case
          </Text>
          <View style={{ height: 14 }} />
          <PrimaryButton label="Continue packing" onPress={() => router.push(`/pack/${trip.id}`)} />
        </View>

        <Text style={styles.sectionTitle}>By category</Text>
        {byCategory.map((c) => (
          <View key={c.category} style={styles.catRow}>
            <Text style={styles.catName}>{c.category}</Text>
            <Text style={styles.catCount}>{c.packed}/{c.total} packed</Text>
            <View style={styles.catBar}>
              <View style={[styles.catFill, { width: `${c.total === 0 ? 0 : Math.round((c.packed / c.total) * 100)}%` }]} />
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Trip actions</Text>
        <View style={styles.actions}>
          <PrimaryButton label="Pack this trip again" onPress={reuse} />
          <View style={{ height: 10 }} />
          <GhostButton label="Save list as template" onPress={() => { saveTemplate(`${trip.destination} ${TRIP_TYPE_LABEL[trip.tripType]}`, trip); setMessage('Saved as a template. Find it under Templates.'); }} />
          <View style={{ height: 10 }} />
          <GhostButton
            label={confirmDelete ? 'Tap again to delete this trip' : 'Delete trip'}
            onPress={() => {
              if (confirmDelete) {
                deleteTrip(trip.id);
                router.replace('/');
              } else {
                setConfirmDelete(true);
              }
            }}
          />
        </View>
        {message ? <Text style={styles.messageText}>{message}</Text> : null}

        <Text style={styles.sectionTitle}>History for this trip</Text>
        {tripHistory.length === 0 ? (
          <Text style={styles.body}>No activity recorded for this trip yet.</Text>
        ) : (
          tripHistory.map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <Text style={styles.historyDot}>✈</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyTitle}>{h.title}</Text>
                <Text style={styles.historyMeta}>{new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  body: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  banner: {
    backgroundColor: palette.teal,
    borderRadius: radii.card,
    padding: 20,
    marginTop: 14,
  },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bannerDest: { fontFamily: 'ZillaSlab_700Bold', fontSize: 30, lineHeight: 34, color: '#FFFFFF', flex: 1 },
  bannerMeta: { ...type.body, color: '#CCFBF1', marginTop: 4 },
  demoNote: { ...type.bodyStrong, color: '#FED7AA', marginTop: 10 },
  progressCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 18,
    marginTop: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  progressTop: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  bigNumber: { fontFamily: 'ZillaSlab_700Bold', fontSize: 48, lineHeight: 50, color: palette.teal },
  bigLabel: { ...type.caption, color: palette.inkLight, textTransform: 'uppercase' },
  progressText: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 24, marginBottom: 10 },
  catRow: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
  },
  catName: { ...type.subtitle, color: palette.ink },
  catCount: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  catBar: {
    backgroundColor: palette.groundDeep,
    borderRadius: 999,
    height: 10,
    marginTop: 10,
    overflow: 'hidden',
  },
  catFill: { height: '100%', backgroundColor: palette.teal, borderRadius: 999 },
  actions: { marginTop: 4 },
  messageText: { color: palette.tealDeep, ...type.body, marginTop: 12 },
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
});
