import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { readBookmarks } from '../../lib/bookmarks';
import { readTrips, type Trip } from '../../lib/trips';
import { readVisits, type Visit } from '../../lib/adventures';
import { readInterests } from '../../lib/interests';
import type { Place } from '../../lib/places';

const KEYS = {
  trips: 'explorearoundyou-trips',
  saved: 'explorearoundyou-saved',
  visits: 'explorearoundyou-visits',
  interests: 'explorearoundyou-interests',
} as const;

export const secureSessionStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export async function loadNativeState(): Promise<{
  trips: Trip[];
  saved: Place[];
  visits: Visit[];
  interests: string[];
}> {
  const [tripsRaw, savedRaw, visitsRaw, interestsRaw] = await Promise.all([
    AsyncStorage.getItem(KEYS.trips),
    AsyncStorage.getItem(KEYS.saved),
    AsyncStorage.getItem(KEYS.visits),
    AsyncStorage.getItem(KEYS.interests),
  ]);
  return {
    trips: readTrips(tripsRaw),
    saved: readBookmarks(savedRaw),
    visits: readVisits(visitsRaw),
    interests: readInterests(interestsRaw),
  };
}

export async function saveNativeTrips(trips: Trip[]) {
  await AsyncStorage.setItem(KEYS.trips, JSON.stringify(trips));
}

export async function saveNativeSaved(places: Place[]) {
  await AsyncStorage.setItem(KEYS.saved, JSON.stringify(places));
}

export async function saveNativeVisits(visits: Visit[]) {
  await AsyncStorage.setItem(KEYS.visits, JSON.stringify(visits));
}

export async function saveNativeInterests(interests: string[]) {
  await AsyncStorage.setItem(KEYS.interests, JSON.stringify(interests));
}
