import React, { useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { createTrip, tripDates, tripStatus, type Trip } from '../../lib/trips';
import { tripShareText, tripShareUrl } from '../../lib/sharing';
import type { Palette } from '../theme';

const SHARE_ORIGIN = 'https://vsp6692.github.io';

type Props = {
  palette: Palette;
  trips: Trip[];
  onChangeTrips: (trips: Trip[]) => void;
};

export default function TripsScreen({ palette, trips, onChangeTrips }: Props) {
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');

  function addTrip() {
    if (!name.trim() || !destination.trim()) return;
    try {
      const created = createTrip({ name: name.trim(), destination: destination.trim(), startDate: '', endDate: '', travellers: 1, cover: 'city' });
      onChangeTrips([created, ...trips]);
      setName('');
      setDestination('');
    } catch {
      // Validation error handled by keeping inputs intact.
    }
  }

  async function shareTrip(trip: Trip) {
    const text = tripShareText(SHARE_ORIGIN, trip);
    const url = tripShareUrl(SHARE_ORIGIN, trip);
    await Share.share({ title: trip.name, message: text, url });
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <Text style={[styles.heading, { color: palette.ink }]}>My Trips</Text>
      <View style={[styles.form, { backgroundColor: palette.card, borderColor: palette.line }]}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="New trip name"
          placeholderTextColor={palette.muted}
          style={[styles.input, { color: palette.ink, borderColor: palette.line }]}
        />
        <TextInput
          value={destination}
          onChangeText={setDestination}
          placeholder="Destination city or region"
          placeholderTextColor={palette.muted}
          style={[styles.input, { color: palette.ink, borderColor: palette.line }]}
        />
        <Pressable style={[styles.btn, { backgroundColor: palette.primary }]} onPress={addTrip}>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Create trip</Text>
        </Pressable>
      </View>

      <FlatList
        data={trips}
        keyExtractor={t => t.id}
        contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
        ListEmptyComponent={<Text style={{ color: palette.muted, textAlign: 'center', marginTop: 24 }}>No trips yet. Create your first trip above.</Text>}
        renderItem={({ item }) => (
          <View style={[styles.tripCard, { backgroundColor: palette.card, borderColor: palette.line }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.primary, fontSize: 11, fontWeight: '700' }}>{tripStatus(item)}</Text>
              <Text style={[styles.tripName, { color: palette.ink }]}>{item.name}</Text>
              <Text style={{ color: palette.muted, fontSize: 13 }}>{item.destination} · {tripDates(item)}</Text>
              <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4 }}>{item.places.length} stops · {item.memories.length} notes</Text>
            </View>
            <Pressable style={[styles.shareBtn, { borderColor: palette.line }]} onPress={() => void shareTrip(item)}>
              <Text style={{ color: palette.ink, fontWeight: '600', fontSize: 12 }}>Share</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 26, fontWeight: '700', marginBottom: 14 },
  form: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10, marginBottom: 16 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 15 },
  btn: { borderRadius: 12, height: 44, alignItems: 'center', justifyContent: 'center' },
  tripCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  tripName: { fontSize: 17, fontWeight: '700', marginVertical: 2 },
  shareBtn: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
});
