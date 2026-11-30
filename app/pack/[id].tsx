import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, Chip, DemoBadge, Field, GhostButton, LiveBadge, PrimaryButton, SuitcaseFill } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, radii, type, useResponsive } from '@/lib/theme';
import { PACK_CATEGORIES, packProgress, packedCount, tripDays, TRIP_TYPE_LABEL, type PackCategory } from '@/lib/types';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function PackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { trips, toggleItem, addCustomItem, deleteItem, saveTemplate } = useApp();
  const { pad, contentMaxWidth, twoPane } = useResponsive();
  const trip = trips.find((t) => t.id === params.id);

  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<PackCategory>('Extras');
  const [customQty, setCustomQty] = useState(1);
  const [templateName, setTemplateName] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);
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
  const allPacked = trip.items.length > 0 && progress === 100;

  const addItem = () => {
    if (!customName.trim()) return;
    addCustomItem(trip.id, customName.trim(), customCategory, customQty);
    setCustomName('');
    setCustomQty(1);
    setMessage('Added to the list.');
  };

  const saveAsTemplate = () => {
    if (!templateName.trim()) {
      setMessage('Name the template first.');
      return;
    }
    setSavingTemplate(true);
    saveTemplate(templateName.trim(), trip);
    setSavingTemplate(false);
    setTemplateName('');
    setMessage(`Saved as template "${templateName.trim()}". Find it under Templates.`);
  };

  const sections = PACK_CATEGORIES.map((category) => ({
    category,
    items: trip.items.filter((i) => i.category === category),
  })).filter((s) => s.items.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Trips" onPress={() => router.replace('/')} />
        {/* Teal header banner */}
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
          <View style={styles.bannerProgress}>
            <SuitcaseFill progress={progress} />
            <Text style={styles.bannerProgressText}>
              {packedCount(trip)} of {trip.items.length} packed · {progress}%
            </Text>
          </View>
          {allPacked ? (
            <Text style={styles.packedCheer}>Suitcase full. You are ready to go. ✈</Text>
          ) : null}
        </View>

        {twoPane ? (
          <View style={styles.twoPane}>
            {sections.map((section) => (
              <View key={section.category} style={styles.pane}>
                <Section
                  category={section.category}
                  items={section.items}
                  onToggle={(itemId) => toggleItem(trip.id, itemId)}
                  onDelete={(itemId) => deleteItem(trip.id, itemId)}
                />
              </View>
            ))}
          </View>
        ) : (
          sections.map((section) => (
            <Section
              key={section.category}
              category={section.category}
              items={section.items}
              onToggle={(itemId) => toggleItem(trip.id, itemId)}
              onDelete={(itemId) => deleteItem(trip.id, itemId)}
            />
          ))
        )}

        <Text style={styles.sectionTitle}>Add your own item</Text>
        <View style={styles.addCard}>
          <Field label="Item" placeholder="Chargers, books, snacks…" value={customName} onChangeText={setCustomName} />
          <View style={styles.chipRow}>
            {PACK_CATEGORIES.map((c) => (
              <Chip key={c} label={c} selected={customCategory === c} onPress={() => setCustomCategory(c)} />
            ))}
          </View>
          <View style={styles.qtyRow}>
            <Text style={styles.qtyLabel}>Quantity</Text>
            <Pressable onPress={() => setCustomQty((n) => Math.max(1, n - 1))} accessibilityRole="button" style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.qtyValue}>{customQty}</Text>
            <Pressable onPress={() => setCustomQty((n) => Math.min(20, n + 1))} accessibilityRole="button" style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
          <PrimaryButton label="Add to the list" onPress={addItem} />
        </View>

        <Text style={styles.sectionTitle}>Keep this list for next time</Text>
        <View style={styles.addCard}>
          <Field label="Template name" placeholder="Beach weekend, Work trip…" value={templateName} onChangeText={setTemplateName} />
          {savingTemplate ? <BouncingDots /> : <GhostButton label="Save as template" onPress={saveAsTemplate} />}
        </View>
        {message ? <Text style={styles.messageText}>{message}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  category,
  items,
  onToggle,
  onDelete,
}: {
  category: PackCategory;
  items: { id: string; name: string; qty: number; why: string; packed: boolean }[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const packed = items.filter((i) => i.packed).length;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        {category} · {packed}/{items.length}
      </Text>
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onToggle(item.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.packed }}
          style={[styles.itemRow, item.packed ? styles.itemRowPacked : undefined]}
        >
          <View style={[styles.check, item.packed ? styles.checkOn : styles.checkOff]}>
            {item.packed ? <Text style={styles.checkMark}>✓</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemName, item.packed ? styles.itemNamePacked : undefined]}>
              {item.name}
            </Text>
            <Text style={styles.itemWhy}>{item.why}</Text>
          </View>
          <Text style={styles.itemQty}>×{item.qty}</Text>
          <Pressable
            onPress={() => onDelete(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.name}`}
            style={styles.deleteBtn}
          >
            <Text style={styles.deleteBtnText}>✕</Text>
          </Pressable>
        </Pressable>
      ))}
    </View>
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
  bannerProgress: { marginTop: 16, gap: 6 },
  bannerProgressText: { ...type.bodyStrong, color: '#FFFFFF' },
  packedCheer: { ...type.bodyStrong, color: '#FED7AA', marginTop: 10 },
  section: { marginTop: 8 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 22, marginBottom: 10 },
  itemRow: {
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
  itemRowPacked: { backgroundColor: palette.tealPale, borderColor: palette.tealSoft },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  checkOff: { borderColor: palette.teal, backgroundColor: palette.surface },
  checkOn: { borderColor: palette.teal, backgroundColor: palette.teal },
  checkMark: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  itemName: { ...type.subtitle, color: palette.ink },
  itemNamePacked: { textDecorationLine: 'line-through', color: palette.inkLight },
  itemWhy: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  itemQty: { ...type.bodyStrong, color: palette.teal },
  deleteBtn: { padding: 6 },
  deleteBtnText: { fontSize: 16, color: palette.muted },
  twoPane: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  pane: { flex: 1, minWidth: 280 },
  addCard: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  qtyLabel: { ...type.subtitle, color: palette.ink },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.ground,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 20, fontWeight: '800', color: palette.teal },
  qtyValue: { ...type.subtitle, color: palette.ink, minWidth: 24, textAlign: 'center' },
  messageText: { color: palette.tealDeep, ...type.body, marginTop: 12 },
});
