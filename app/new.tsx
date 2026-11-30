import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { packRemote } from '@/lib/ai';
import { BouncingDots, Chip, DemoBadge, Field, GhostButton, LiveBadge, PrimaryButton } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import { TRIP_TYPES, WEATHER_VIBES, tripDays, type TripType, type WeatherVibe } from '@/lib/types';

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultDates(): { start: string; end: string } {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 2);
  return { start: toIso(start), end: toIso(end) };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function NewTripScreen() {
  const router = useRouter();
  const { addTrip, templates, tripFromTemplate } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [destination, setDestination] = useState('');
  const [dates, setDates] = useState(defaultDates);
  const [tripType, setTripType] = useState<TripType>('city');
  const [travelers, setTravelers] = useState(1);
  const [weather, setWeather] = useState<WeatherVibe>('mild');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultSource, setResultSource] = useState<'live' | 'demo' | null>(null);

  const validDates =
    DATE_RE.test(dates.start) && DATE_RE.test(dates.end) && dates.end >= dates.start;

  const generate = async () => {
    if (!destination.trim()) {
      setError('Tell PackPal where you are going — a city, a beach, anywhere.');
      return;
    }
    if (!validDates) {
      setError('Dates need the YYYY-MM-DD shape, and the return date cannot be before the trip starts.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const days = tripDays(dates.start, dates.end);
      const result = await packRemote({
        destination: destination.trim(),
        tripType,
        days,
        travelers,
        weather,
      });
      setResultSource(result.source);
      const trip = addTrip(
        {
          destination: destination.trim(),
          tripType,
          startDate: dates.start,
          endDate: dates.end,
          travelers,
          weather,
        },
        result.items,
        result.source,
      );
      router.replace(`/pack/${trip.id}`);
    } catch {
      setError('Could not build the list. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const startFromTemplate = (templateId: string) => {
    if (!destination.trim()) {
      setError('Enter a destination first — the template needs somewhere to go.');
      return;
    }
    if (!validDates) {
      setError('Dates need the YYYY-MM-DD shape, and the return date cannot be before the trip starts.');
      return;
    }
    const trip = tripFromTemplate(templateId, {
      destination: destination.trim(),
      tripType,
      startDate: dates.start,
      endDate: dates.end,
      travelers,
      weather,
    });
    if (trip) router.replace(`/pack/${trip.id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.kicker}>NEW TRIP</Text>
        <Text style={styles.display}>Where to next?</Text>
        <Text style={styles.intro}>
          PackPal builds a categorized list for the trip — essentials, clothes, toiletries, tech,
          documents and extras — with a quantity and a reason for every item.
        </Text>

        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>PackPal builds your list</Text>
          <Text style={styles.bannerBody}>
            The list comes from the live service when it is connected, or from the on-device demo
            generator when it is not. The result always says which one it was.
          </Text>
          {resultSource === 'live' ? <LiveBadge /> : resultSource === 'demo' ? <DemoBadge /> : null}
        </View>

        <Field label="Destination" placeholder="Goa, New York, the mountains…" value={destination} onChangeText={setDestination} />
        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <Field label="Start date" placeholder="2026-12-18" value={dates.start} onChangeText={(v) => setDates((d) => ({ ...d, start: v }))} />
          </View>
          <View style={styles.dateField}>
            <Field label="End date" placeholder="2026-12-21" value={dates.end} onChangeText={(v) => setDates((d) => ({ ...d, end: v }))} />
          </View>
        </View>
        {validDates ? (
          <Text style={styles.daysNote}>{tripDays(dates.start, dates.end)} day trip</Text>
        ) : null}

        <Text style={styles.sectionTitle}>Trip type</Text>
        <View style={styles.chipRow}>
          {TRIP_TYPES.map((t) => (
            <Chip key={t.id} label={`${t.label} — ${t.blurb}`} selected={tripType === t.id} onPress={() => setTripType(t.id)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Travelers</Text>
        <View style={styles.stepper}>
          <Pressable
            onPress={() => setTravelers((n) => Math.max(1, n - 1))}
            accessibilityRole="button"
            style={styles.stepBtn}
          >
            <Text style={styles.stepBtnText}>−</Text>
          </Pressable>
          <Text style={styles.stepValue}>{travelers} {travelers === 1 ? 'traveler' : 'travelers'}</Text>
          <Pressable
            onPress={() => setTravelers((n) => Math.min(12, n + 1))}
            accessibilityRole="button"
            style={styles.stepBtn}
          >
            <Text style={styles.stepBtnText}>+</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Weather vibe</Text>
        <View style={styles.chipRow}>
          {WEATHER_VIBES.map((w) => (
            <Chip key={w.id} label={w.label} selected={weather === w.id} onPress={() => setWeather(w.id)} />
          ))}
        </View>

        {busy ? (
          <BouncingDots />
        ) : (
          <PrimaryButton label="Build my packing list" onPress={() => void generate()} />
        )}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {templates.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Or start from a template</Text>
            {templates.map((t) => (
              <View key={t.id} style={styles.templateRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.templateName}>{t.name}</Text>
                  <Text style={styles.templateMeta}>{t.items.length} items · {t.tripType}</Text>
                </View>
                <GhostButton label="Use" onPress={() => startFromTemplate(t.id)} />
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.teal, marginTop: 16, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  banner: {
    backgroundColor: palette.tealPale,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.tealSoft,
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
    gap: 8,
  },
  bannerTitle: { ...type.subtitle, color: palette.tealDeep },
  bannerBody: { ...type.body, color: palette.body },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateField: { flex: 1 },
  daysNote: { ...type.bodyStrong, color: palette.teal, marginTop: -4, marginBottom: 8 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 20, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 24, fontWeight: '800', color: palette.teal },
  stepValue: { ...type.subtitle, color: palette.ink },
  errorText: { color: palette.error, ...type.body, marginTop: 14 },
  templateRow: {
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
  templateName: { ...type.subtitle, color: palette.ink },
  templateMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
});
