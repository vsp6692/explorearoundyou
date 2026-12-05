import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { samePlace, type Visit } from '../lib/adventures';
import { readSharedArea, readSharedPlace, type SharedArea } from '../lib/sharing';
import type { Place } from '../lib/places';
import type { Trip } from '../lib/trips';
import ExploreScreen from './src/screens/ExploreScreen';
import TripsScreen from './src/screens/TripsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import {
  loadNativeState,
  saveNativeInterests,
  saveNativeSaved,
  saveNativeTrips,
} from './src/storage';
import { darkPalette, lightPalette } from './src/theme';

type Tab = 'explore' | 'trips' | 'profile';

export default function App() {
  const scheme = useColorScheme();
  const palette = scheme === 'dark' ? darkPalette : lightPalette;
  const [tab, setTab] = useState<Tab>('explore');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [saved, setSaved] = useState<Place[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [incomingPlace, setIncomingPlace] = useState<Place | null>(null);
  const [incomingArea, setIncomingArea] = useState<SharedArea | null>(null);

  useEffect(() => {
    void loadNativeState().then(state => {
      setTrips(state.trips);
      setSaved(state.saved);
      setVisits(state.visits);
      setInterests(state.interests);
    });
  }, []);

  useEffect(() => {
    function handleUrl(url: string | null) {
      if (!url) return;
      const queryIndex = url.indexOf('?');
      if (queryIndex < 0) return;
      const search = url.slice(queryIndex);
      const place = readSharedPlace(search);
      if (place) { setIncomingPlace(place); setTab('explore'); return; }
      const area = readSharedArea(search);
      if (area) { setIncomingArea(area); setTab('explore'); }
    }
    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', event => handleUrl(event.url));
    return () => sub.remove();
  }, []);

  function toggleSave(place: Place) {
    const next = saved.some(p => samePlace(p, place)) ? saved.filter(p => !samePlace(p, place)) : [...saved, place];
    setSaved(next);
    void saveNativeSaved(next);
  }

  function updateTrips(next: Trip[]) {
    setTrips(next);
    void saveNativeTrips(next);
  }

  function toggleInterest(category: string) {
    const next = interests.includes(category) ? interests.filter(i => i !== category) : [...interests, category];
    setInterests(next);
    void saveNativeInterests(next);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.card }]} edges={['top', 'bottom']}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <View style={{ flex: 1 }}>
          {tab === 'explore' && (
            <ExploreScreen
              palette={palette}
              saved={saved}
              onToggleSave={toggleSave}
              incomingPlace={incomingPlace}
              incomingArea={incomingArea}
            />
          )}
          {tab === 'trips' && <TripsScreen palette={palette} trips={trips} onChangeTrips={updateTrips} />}
          {tab === 'profile' && (
            <ProfileScreen
              palette={palette}
              saved={saved}
              trips={trips}
              visits={visits}
              interests={interests}
              onToggleInterest={toggleInterest}
            />
          )}
        </View>
        <View style={[styles.tabBar, { backgroundColor: palette.card, borderTopColor: palette.line }]}>
          {([
            { id: 'explore', label: 'Explore' },
            { id: 'trips', label: 'My Trips' },
            { id: 'profile', label: 'Profile' },
          ] as const).map(item => {
            const active = tab === item.id;
            return (
              <Pressable key={item.id} onPress={() => setTab(item.id)} style={[styles.tabBtn, active && { backgroundColor: palette.primarySoft }]}>
                <Text style={{ color: active ? palette.primary : palette.muted, fontWeight: active ? '700' : '500', fontSize: 13 }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingHorizontal: 10, paddingVertical: 6, gap: 8 },
  tabBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
