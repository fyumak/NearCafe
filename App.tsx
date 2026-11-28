import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CafeCard } from './src/components/CafeCard';
import { fetchNearbyCafes } from './src/services/overpass';
import type { Cafe } from './src/types';
import { distanceMeters } from './src/utils/distance';

const RADII = [500, 1000, 2000];
type SortMode = 'score' | 'distance';
// Kullanıcı bu kadar hareket edince liste yeniden çekilir.
const REFETCH_AFTER_M = 300;

export default function App() {
  return (
    <SafeAreaProvider>
      <CafesScreen />
    </SafeAreaProvider>
  );
}

function CafesScreen() {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [permission, setPermission] = useState<'pending' | 'granted' | 'denied'>('pending');
  const [radius, setRadius] = useState(1000);
  const [sort, setSort] = useState<SortMode>('score');
  const [onlyWifi, setOnlyWifi] = useState(false);
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastFetchAt = useRef<{ lat: number; lon: number } | null>(null);

  // 1) Konum izni + canlı konum takibi
  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermission('denied');
        return;
      }
      setPermission('granted');
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 50 },
        (loc) => setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude }),
      );
    })().catch((e) => setError(String(e)));
    return () => sub?.remove();
  }, []);

  const load = useCallback(async (lat: number, lon: number, r: number) => {
    setLoading(true);
    setError(null);
    try {
      setCafes(await fetchNearbyCafes(lat, lon, r));
      lastFetchAt.current = { lat, lon };
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // 2) Yarıçap değişince veya kullanıcı yeterince uzaklaşınca yeniden çek
  useEffect(() => {
    if (!coords) return;
    const last = lastFetchAt.current;
    if (!last || distanceMeters(last.lat, last.lon, coords.lat, coords.lon) > REFETCH_AFTER_M) {
      load(coords.lat, coords.lon, radius);
    }
  }, [coords, radius, load]);

  const onRadius = (r: number) => {
    setRadius(r);
    if (coords) load(coords.lat, coords.lon, r);
  };

  const list = useMemo(() => {
    // Mesafeleri anlık konuma göre güncelle
    const withDist = coords
      ? cafes.map((c) => ({ ...c, distanceM: distanceMeters(coords.lat, coords.lon, c.lat, c.lon) }))
      : cafes;
    const filtered = onlyWifi ? withDist.filter((c) => c.work.wifi === 'yes') : withDist;
    return [...filtered].sort((a, b) =>
      sort === 'distance' ? a.distanceM - b.distanceM : b.work.score - a.work.score || a.distanceM - b.distanceM,
    );
  }, [cafes, coords, onlyWifi, sort]);

  if (permission === 'denied') {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>Konum izni gerekli</Text>
        <Text style={styles.muted}>
          {Platform.OS === 'web'
            ? 'Tarayıcının adres çubuğundaki kilit simgesinden konum iznini açıp sayfayı yenile.'
            : 'Yakındaki kafeleri bulmak için konumuna erişmemiz gerekiyor.'}
        </Text>
        {Platform.OS !== 'web' ? (
          <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
            <Text style={styles.buttonText}>Ayarları aç</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>☕ Çalışma Kafeleri</Text>
        <Text style={styles.muted}>
          {coords ? `Konum: ${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : 'Konum alınıyor…'}
        </Text>
        <View style={styles.chips}>
          {RADII.map((r) => (
            <Chip key={r} label={r < 1000 ? `${r} m` : `${r / 1000} km`} active={radius === r} onPress={() => onRadius(r)} />
          ))}
          <Chip label="Sadece Wi-Fi" active={onlyWifi} onPress={() => setOnlyWifi((v) => !v)} />
          <Chip
            label={sort === 'score' ? 'Sıra: Uygunluk' : 'Sıra: Mesafe'}
            active
            onPress={() => setSort((s) => (s === 'score' ? 'distance' : 'score'))}
          />
        </View>
      </View>

      {error ? <Text style={styles.error}>Hata: {error}</Text> : null}
      {loading && cafes.length === 0 ? <ActivityIndicator style={{ marginTop: 40 }} size="large" /> : null}

      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <CafeCard cafe={item} />}
        refreshing={loading}
        onRefresh={() => coords && load(coords.lat, coords.lon, radius)}
        ListEmptyComponent={
          !loading && coords ? <Text style={[styles.muted, { textAlign: 'center', marginTop: 40 }]}>Bu yarıçapta kafe bulunamadı.</Text> : undefined
        }
        ListFooterComponent={<Text style={styles.footer}>Veri: © OpenStreetMap katkıcıları</Text>}
      />
    </SafeAreaView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f1ec' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f4f1ec' },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: '700' },
  muted: { color: '#666', marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#e2ddd5' },
  chipActive: { backgroundColor: '#6b4423' },
  chipText: { color: '#333' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  error: { color: '#c53030', marginHorizontal: 16, marginTop: 8 },
  button: { marginTop: 16, backgroundColor: '#6b4423', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  buttonText: { color: '#fff', fontWeight: '600' },
  footer: { textAlign: 'center', color: '#999', fontSize: 12, marginVertical: 16 },
});
