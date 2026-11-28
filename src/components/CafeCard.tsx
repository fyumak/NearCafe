import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Cafe } from '../types';
import { formatDistance } from '../utils/distance';

function openInMaps(c: Cafe) {
  const label = encodeURIComponent(c.name);
  const web = `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lon}`;
  if (Platform.OS === 'web') {
    window.open(web, '_blank', 'noopener');
    return;
  }
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?ll=${c.lat},${c.lon}&q=${label}`
      : `geo:${c.lat},${c.lon}?q=${c.lat},${c.lon}(${label})`;
  Linking.openURL(url).catch(() =>
    Linking.openURL(web),
  );
}

const badge = (v: 'yes' | 'no' | 'unknown') => (v === 'yes' ? '✅' : v === 'no' ? '❌' : '❔');

export function CafeCard({ cafe }: { cafe: Cafe }) {
  const { score, wifi, outlets, reasons } = cafe.work;
  const color = score >= 70 ? '#1f9d55' : score >= 45 ? '#d69e2e' : '#c53030';
  return (
    <Pressable style={styles.card} onPress={() => openInMaps(cafe)}>
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>{cafe.name}</Text>
        <Text style={[styles.score, { backgroundColor: color }]}>{score}</Text>
      </View>
      <Text style={styles.meta}>
        {formatDistance(cafe.distanceM)} · Wi-Fi {badge(wifi)} · Priz {badge(outlets)}
      </Text>
      {cafe.tags['opening_hours'] ? (
        <Text style={styles.meta} numberOfLines={1}>🕒 {cafe.tags['opening_hours']}</Text>
      ) : null}
      {reasons.length > 0 ? <Text style={styles.reasons}>{reasons.join(' · ')}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginHorizontal: 16, marginVertical: 6, elevation: 1, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 17, fontWeight: '600', flex: 1, marginRight: 8 },
  score: { color: '#fff', fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  meta: { color: '#555', marginTop: 4 },
  reasons: { color: '#2b6cb0', marginTop: 6, fontSize: 13 },
});
