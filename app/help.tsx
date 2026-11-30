import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GhostButton } from '@/components/ui';
import { palette, type, useResponsive } from '@/lib/theme';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Pack the night before',
    body: 'A list made the night before beats a list made at the door. Check items off as they go into the case, not from memory at the taxi.',
  },
  {
    title: 'Roll, do not fold',
    body: 'Rolling clothes saves space and creases less than folding. Put heavy items at the bottom near the wheels so the case balances.',
  },
  {
    title: 'Essentials go in hand luggage',
    body: 'Passport, medication, charger and one change of clothes travel with you, never in the checked case. If a bag goes missing, your trip still works.',
  },
  {
    title: 'One bag of liquids, always',
    body: 'Toiletries in one clear bag, under the liquid limit, at the top of your hand luggage. Security takes seconds when the bag is ready to lift out.',
  },
  {
    title: 'Photograph your documents',
    body: 'Keep a photo of your passport and bookings on your phone and a copy in your email. A lost passport is a problem; a lost passport with no copy is a much bigger one.',
  },
  {
    title: 'PackPal lists are suggestions, not rules',
    body: 'The lists in this app are a starting point built from your trip type, length and weather. Add your own items, delete what does not fit you, and trust your own judgment over any list.',
  },
];

export default function HelpScreen() {
  const router = useRouter();
  const { pad, contentMaxWidth } = useResponsive();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.display}>Packing help</Text>
        <Text style={styles.intro}>Six habits that stop the 2 AM “did I forget something?” panic.</Text>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text style={styles.cardTitle}>{s.title}</Text>
            <Text style={styles.cardBody}>{s.body}</Text>
          </View>
        ))}
        <Text style={styles.footnote}>
          PackPal never stores payment details. Lists are yours — add, delete and re-use them freely.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 6 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardTitle: { ...type.subtitle, color: palette.ink },
  cardBody: { ...type.body, color: palette.body, marginTop: 6 },
  footnote: { ...type.caption, color: palette.inkLight, marginTop: 18 },
});
