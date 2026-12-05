import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { discover, distanceKm, type Place } from '../../lib/places';
import {
  discoverMapbox,
  forwardMapbox,
  hasMapboxSearch,
  retrieveMapbox,
  suggestMapbox,
  type MapboxSuggestion,
} from '../../lib/mapbox-search';
import { DISCOVERY_CATEGORIES, type DiscoveryCategoryId } from '../../lib/discovery-categories';
import { FALLBACK_AREA } from '../../lib/location';
import { placeShareUrl } from '../../lib/sharing';
import { samePlace } from '../../lib/adventures';
import type { Palette } from '../theme';

const SHARE_ORIGIN = 'https://vsp6692.github.io';

type Props = {
  palette: Palette;
  saved: Place[];
  onToggleSave: (place: Place) => void;
  incomingPlace?: Place | null;
  incomingArea?: { name: string; lat: number; lon: number; categoryId: DiscoveryCategoryId; radius: number } | null;
};

export default function ExploreScreen({ palette, saved, onToggleSave, incomingPlace, incomingArea }: Props) {
  const mapRef = useRef<MapView | null>(null);
  const [center, setCenter] = useState(FALLBACK_AREA);
  const [categoryId, setCategoryId] = useState<DiscoveryCategoryId>('Everything');
  const [places, setPlaces] = useState<Place[]>([]);
  const [selected, setSelected] = useState<Place | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<MapboxSuggestion[]>([]);
  const [status, setStatus] = useState('Finding your location…');
  const sessionToken = useRef(`rn-${Date.now()}`);

  useEffect(() => {
    if (incomingPlace) {
      setCenter({ name: incomingPlace.name, lat: incomingPlace.lat, lon: incomingPlace.lon });
      setSelected(incomingPlace);
      setStatus('Opened shared place');
      return;
    }
    if (incomingArea) {
      setCenter({ name: incomingArea.name, lat: incomingArea.lat, lon: incomingArea.lon });
      setCategoryId(incomingArea.categoryId);
      setStatus(`Viewing ${incomingArea.name}`);
      return;
    }
    void requestGps(true);
  }, [incomingPlace, incomingArea]);

  async function requestGps(startup = false) {
    setStatus('Finding your location…');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setStatus(startup ? 'Location declined · Showing Chennai example area' : 'Location permission declined');
        return;
      }
      const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const here = { name: 'Your location', lat: fix.coords.latitude, lon: fix.coords.longitude };
      setCenter(here);
      setStatus('Near your location');
      mapRef.current?.animateToRegion({ latitude: here.lat, longitude: here.lon, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 400);
    } catch {
      setStatus(startup ? 'Location unavailable · Showing Chennai example area' : 'Location unavailable');
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const cat = DISCOVERY_CATEGORIES.find(c => c.id === categoryId)?.base || 'Everything';
    const load = async () => {
      try {
        const found = hasMapboxSearch()
          ? await discoverMapbox(center.lat, center.lon, 5, categoryId, controller.signal)
          : await discover(center.lat, center.lon, 5, cat, controller.signal);
        if (!controller.signal.aborted) setPlaces(found);
      } catch {
        // Keep previously loaded places on transient network failure.
      }
    };
    void load();
    return () => controller.abort();
  }, [center.lat, center.lon, categoryId]);

  useEffect(() => {
    if (!hasMapboxSearch() || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void suggestMapbox(query, center, sessionToken.current, controller.signal)
        .then(items => { if (!controller.signal.aborted) setSuggestions(items); })
        .catch(() => {});
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, center.lat, center.lon]);

  async function pickSuggestion(item: MapboxSuggestion) {
    setSuggestions([]);
    setQuery(item.name);
    const loc = await retrieveMapbox(item.mapboxId, sessionToken.current, center, new AbortController().signal);
    sessionToken.current = `rn-${Date.now()}`;
    if (!loc) return;
    setCenter({ name: loc.name, lat: loc.lat, lon: loc.lon });
    mapRef.current?.animateToRegion({ latitude: loc.lat, longitude: loc.lon, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 400);
    if (loc.place) setSelected(loc.place);
  }

  async function submitSearch() {
    if (!query.trim()) return;
    setSuggestions([]);
    if (!hasMapboxSearch()) return;
    const found = await forwardMapbox(query.trim(), center, undefined, new AbortController().signal).catch(() => []);
    if (found[0]) {
      setCenter({ name: found[0].name, lat: found[0].lat, lon: found[0].lon });
      mapRef.current?.animateToRegion({ latitude: found[0].lat, longitude: found[0].lon, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 400);
      if (found[0].place) setSelected(found[0].place);
    }
  }

  function openDirections(place: Place) {
    const label = encodeURIComponent(place.name);
    const url = Platform.OS === 'ios'
      ? `maps://?q=${label}&ll=${place.lat},${place.lon}`
      : `geo:${place.lat},${place.lon}?q=${place.lat},${place.lon}(${label})`;
    void Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`)
    );
  }

  async function sharePlace(place: Place) {
    const url = placeShareUrl(SHARE_ORIGIN, place);
    await Share.share({ title: place.name, message: `${place.name} — ${url}`, url });
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: center.lat, longitude: center.lon, latitudeDelta: 0.035, longitudeDelta: 0.035 }}
      >
        {places.slice(0, 60).map(p => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.lat, longitude: p.lon }}
            title={p.name}
            description={p.address || p.category}
            onPress={() => setSelected(p)}
          />
        ))}
      </MapView>

      <View style={styles.topOverlay}>
        <View style={[styles.searchPill, { backgroundColor: palette.card, borderColor: palette.line }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            placeholder="Search places, restaurants, or cities"
            placeholderTextColor={palette.muted}
            style={[styles.searchInput, { color: palette.ink }]}
            returnKeyType="search"
          />
          <Pressable onPress={() => void requestGps(false)} style={[styles.locateBtn, { backgroundColor: palette.primarySoft }]}>
            <Text style={{ color: palette.primary, fontWeight: '600', fontSize: 12 }}>Near me</Text>
          </Pressable>
        </View>

        {suggestions.length > 0 && (
          <View style={[styles.suggestBox, { backgroundColor: palette.card, borderColor: palette.line }]}>
            {suggestions.slice(0, 5).map(item => (
              <Pressable key={item.mapboxId} style={styles.suggestRow} onPress={() => void pickSuggestion(item)}>
                <Text style={[styles.suggestName, { color: palette.ink }]} numberOfLines={1}>{item.name}</Text>
                {!!item.subtitle && <Text style={[styles.suggestSub, { color: palette.muted }]} numberOfLines={1}>{item.subtitle}</Text>}
              </Pressable>
            ))}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {DISCOVERY_CATEGORIES.map(option => {
            const active = categoryId === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => { setCategoryId(option.id); setSelected(null); }}
                style={[
                  styles.chip,
                  { backgroundColor: active ? palette.primary : palette.card, borderColor: active ? palette.primary : palette.line },
                ]}
              >
                <Text style={{ color: active ? '#fff' : palette.ink, fontSize: 13, fontWeight: '600' }}>{option.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.line }]}>
        {selected ? (
          <View>
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.placeTitle, { color: palette.ink }]}>{selected.name}</Text>
                <Text style={{ color: palette.muted, fontSize: 12 }}>
                  {selected.category} · {distanceKm(center.lat, center.lon, selected.lat, selected.lon).toFixed(1)} km
                </Text>
                {!!selected.address && <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4 }}>{selected.address}</Text>}
              </View>
              <Pressable onPress={() => setSelected(null)} style={styles.closeBtn}>
                <Text style={{ color: palette.muted, fontSize: 18 }}>×</Text>
              </Pressable>
            </View>
            <View style={styles.actionRow}>
              <Pressable style={[styles.primaryPill, { backgroundColor: palette.primary }]} onPress={() => openDirections(selected)}>
                <Text style={{ color: '#fff', fontWeight: '600' }}>Directions</Text>
              </Pressable>
              <Pressable style={[styles.secondaryPill, { borderColor: palette.line }]} onPress={() => onToggleSave(selected)}>
                <Text style={{ color: palette.ink, fontWeight: '600' }}>
                  {saved.some(p => samePlace(p, selected)) ? 'Saved' : 'Save'}
                </Text>
              </Pressable>
              <Pressable style={[styles.secondaryPill, { borderColor: palette.line }]} onPress={() => void sharePlace(selected)}>
                <Text style={{ color: palette.ink, fontWeight: '600' }}>Share</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View>
            <Text style={[styles.sheetTitle, { color: palette.ink }]}>{center.name}</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginBottom: 8 }}>{places.length} places · {status}</Text>
            <FlatList
              horizontal
              data={places.slice(0, 20)}
              keyExtractor={item => item.id}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => setSelected(item)}
                  style={[styles.card, { backgroundColor: palette.bg, borderColor: palette.line }]}
                >
                  <Text style={[styles.cardTitle, { color: palette.ink }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={{ color: palette.muted, fontSize: 12 }}>{item.category} · {item.distance.toFixed(1)} km</Text>
                </Pressable>
              )}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topOverlay: { position: 'absolute', top: 12, left: 12, right: 12, gap: 8 },
  searchPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, height: 46, gap: 8 },
  searchInput: { flex: 1, fontSize: 15 },
  locateBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  suggestBox: { borderRadius: 16, borderWidth: 1, paddingVertical: 4 },
  suggestRow: { paddingHorizontal: 14, paddingVertical: 10 },
  suggestName: { fontSize: 14, fontWeight: '600' },
  suggestSub: { fontSize: 12, marginTop: 2 },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  sheet: { position: 'absolute', left: 10, right: 10, bottom: 10, borderRadius: 20, borderWidth: 1, padding: 14 },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sheetTitle: { fontSize: 16, fontWeight: '700' },
  placeTitle: { fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 6 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  primaryPill: { flex: 1.2, borderRadius: 999, paddingVertical: 10, alignItems: 'center' },
  secondaryPill: { flex: 1, borderRadius: 999, borderWidth: 1, paddingVertical: 10, alignItems: 'center' },
  card: { width: 190, borderRadius: 14, borderWidth: 1, padding: 12, marginRight: 10 },
  cardTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
});
