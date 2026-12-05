import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HISTORY_CATEGORIES } from '../../lib/history';
import type { Place } from '../../lib/places';
import type { Trip } from '../../lib/trips';
import type { Visit } from '../../lib/adventures';
import type { Palette } from '../theme';

type Props = {
  palette: Palette;
  saved: Place[];
  trips: Trip[];
  visits: Visit[];
  interests: string[];
  onToggleInterest: (category: string) => void;
};

export default function ProfileScreen({ palette, saved, trips, visits, interests, onToggleInterest }: Props) {
  return (
    <ScrollView style={[styles.container, { backgroundColor: palette.bg }]} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={[styles.heading, { color: palette.ink }]}>Profile &amp; Preferences</Text>

      <View style={[styles.statsRow, { backgroundColor: palette.card, borderColor: palette.line }]}>
        <View style={styles.stat}><Text style={[styles.statNum, { color: palette.ink }]}>{saved.length}</Text><Text style={{ color: palette.muted, fontSize: 12 }}>Saved</Text></View>
        <View style={styles.stat}><Text style={[styles.statNum, { color: palette.ink }]}>{trips.length}</Text><Text style={{ color: palette.muted, fontSize: 12 }}>Trips</Text></View>
        <View style={styles.stat}><Text style={[styles.statNum, { color: palette.ink }]}>{visits.length}</Text><Text style={{ color: palette.muted, fontSize: 12 }}>Visits</Text></View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.line }]}>
        <Text style={[styles.sectionTitle, { color: palette.ink }]}>Your Interests</Text>
        <Text style={{ color: palette.muted, fontSize: 13, marginBottom: 10 }}>Used to prioritize nearby suggestions on this device.</Text>
        <View style={styles.chips}>
          {HISTORY_CATEGORIES.map(category => {
            const selected = interests.includes(category);
            return (
              <Pressable
                key={category}
                onPress={() => onToggleInterest(category)}
                style={[styles.chip, { backgroundColor: selected ? palette.primary : palette.bg, borderColor: selected ? palette.primary : palette.line }]}
              >
                <Text style={{ color: selected ? '#fff' : palette.ink, fontSize: 13, fontWeight: '600' }}>{category}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.line }]}>
        <Text style={[styles.sectionTitle, { color: palette.ink }]}>Privacy &amp; Sources</Text>
        <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 20 }}>
          Saved places, trips, and preferences stay locally on your device. Optional cloud sync uses Supabase RLS when configured.
        </Text>
        <View style={styles.links}>
          <Pressable onPress={() => void Linking.openURL('https://vsp6692.github.io/explorearoundyou/privacy/')}>
            <Text style={{ color: palette.primary, fontWeight: '600' }}>Privacy Policy ↗</Text>
          </Pressable>
          <Pressable onPress={() => void Linking.openURL('https://vsp6692.github.io/explorearoundyou/credits/')}>
            <Text style={{ color: palette.primary, fontWeight: '600' }}>Sources &amp; Licenses ↗</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heading: { fontSize: 26, fontWeight: '700' },
  statsRow: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, padding: 16 },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: '700' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  links: { flexDirection: 'row', gap: 18, marginTop: 12 },
});
