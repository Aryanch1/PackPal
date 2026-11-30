import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DemoBadge, Field, GhostButton, LeftRail, PrimaryButton, TopTabs } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import { TRIP_TYPE_LABEL, type PackTemplate } from '@/lib/types';

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function TemplatesScreen() {
  const router = useRouter();
  const { templates, deleteTemplate, tripFromTemplate } = useApp();
  const { pad, contentMaxWidth, twoPane, breakpoint } = useResponsive();
  const [applying, setApplying] = useState<PackTemplate | null>(null);
  const [destination, setDestination] = useState('');
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return toIso(d);
  });
  const [end, setEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 16);
    return toIso(d);
  });
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    if (!applying) return;
    if (!destination.trim()) {
      setError('Enter a destination first.');
      return;
    }
    const trip = tripFromTemplate(applying.id, {
      destination: destination.trim(),
      tripType: applying.tripType,
      startDate: start,
      endDate: end,
      travelers: 1,
      weather: 'mild',
    });
    if (trip) router.replace(`/pack/${trip.id}`);
  };

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
      showsVerticalScrollIndicator={false}
    >
      {breakpoint === 'compact' ? <TopTabs current="/templates" /> : null}
      <Text style={styles.kicker}>TEMPLATES</Text>
      <Text style={styles.display}>Pack once,{'\n'}re-use forever.</Text>
      <Text style={styles.intro}>
        A template is a packing list saved from a trip. Apply it to a new destination and the
        whole list lands ready to check off — no rebuilding from scratch.
      </Text>

      {templates.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No templates yet</Text>
          <Text style={styles.emptyBody}>
            Pack a trip, then save its list as a template from the packing screen. Your beach
            weekend and business trips will be one tap away next time.
          </Text>
          <View style={{ height: 12 }} />
          <PrimaryButton label="Plan a trip" onPress={() => router.push('/new')} />
        </View>
      ) : null}

      {twoPane ? (
        <View style={styles.twoPane}>
          {templates.map((t) => (
            <View key={t.id} style={styles.pane}>
              <TemplateCard template={t} onApply={() => { setApplying(t); setError(null); }} onDelete={() => deleteTemplate(t.id)} />
            </View>
          ))}
        </View>
      ) : (
        templates.map((t) => (
          <TemplateCard key={t.id} template={t} onApply={() => { setApplying(t); setError(null); }} onDelete={() => deleteTemplate(t.id)} />
        ))
      )}

      {applying ? (
        <View style={styles.applyCard}>
          <Text style={styles.applyTitle}>Use “{applying.name}” for a new trip</Text>
          <Field label="Destination" placeholder="Where are you going?" value={destination} onChangeText={setDestination} />
          <View style={styles.dateRow}>
            <View style={styles.dateField}>
              <Field label="Start date" placeholder="2026-12-18" value={start} onChangeText={setStart} />
            </View>
            <View style={styles.dateField}>
              <Field label="End date" placeholder="2026-12-21" value={end} onChangeText={setEnd} />
            </View>
          </View>
          <PrimaryButton label="Create trip from template" onPress={apply} />
          <View style={{ height: 10 }} />
          <GhostButton label="Cancel" onPress={() => setApplying(null)} />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      ) : null}
    </ScrollView>
  );

  if (twoPane) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.wideRow}>
          <LeftRail current="/templates" />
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

function TemplateCard({
  template,
  onApply,
  onDelete,
}: {
  template: PackTemplate;
  onApply: () => void;
  onDelete: () => void;
}) {
  const byCategory = template.items.reduce<Record<string, number>>((acc, i) => {
    acc[i.category] = (acc[i.category] ?? 0) + 1;
    return acc;
  }, {});
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName}>{template.name}</Text>
          <Text style={styles.cardMeta}>
            {TRIP_TYPE_LABEL[template.tripType]} · {template.items.length} items
          </Text>
        </View>
        {template.isDemo ? <DemoBadge /> : null}
      </View>
      <View style={styles.chipRow}>
        {Object.entries(byCategory).map(([cat, n]) => (
          <View key={cat} style={styles.miniChip}>
            <Text style={styles.miniChipText}>{cat} {n}</Text>
          </View>
        ))}
      </View>
      <View style={styles.cardActions}>
        <PrimaryButton label="Use template" onPress={onApply} />
        <Pressable onPress={onDelete} accessibilityRole="button" style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  wideRow: { flex: 1, flexDirection: 'row' },
  wideMain: { flex: 1 },
  kicker: { ...type.label, color: palette.teal, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  emptyCard: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: palette.line,
  },
  emptyTitle: { ...type.subtitle, color: palette.ink },
  emptyBody: { ...type.body, color: palette.inkSoft, marginTop: 6 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 30,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardName: { ...type.title, color: palette.ink },
  cardMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  miniChip: {
    backgroundColor: palette.tealPale,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  miniChipText: { fontSize: 13, fontWeight: '700', color: palette.tealDeep },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  deleteBtn: { padding: 8 },
  deleteBtnText: { ...type.bodyStrong, color: palette.error },
  twoPane: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  pane: { flex: 1, minWidth: 280 },
  applyCard: {
    backgroundColor: palette.tealPale,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.tealSoft,
    padding: 16,
    marginTop: 18,
  },
  applyTitle: { ...type.subtitle, color: palette.tealDeep, marginBottom: 12 },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateField: { flex: 1 },
  errorText: { color: palette.error, ...type.body, marginTop: 12 },
});
