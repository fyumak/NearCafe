import type { Cafe } from '../types';
import { distanceMeters } from '../utils/distance';
import { computeWorkScore } from '../utils/workScore';

// Ücretsiz, API anahtarı gerektirmeyen OpenStreetMap Overpass sunucuları.
// Biri yanıt vermezse sıradakine geçilir.
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export async function fetchNearbyCafes(lat: number, lon: number, radiusM: number): Promise<Cafe[]> {
  const query = `
    [out:json][timeout:25];
    (
      nwr(around:${radiusM},${lat},${lon})["amenity"="cafe"];
      nwr(around:${radiusM},${lat},${lon})["amenity"="coworking_space"];
    );
    out center tags;
  `;

  let lastError: unknown;
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
      const json = (await res.json()) as { elements: OverpassElement[] };
      return toCafes(json.elements, lat, lon);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Kafeler alınamadı');
}

function toCafes(elements: OverpassElement[], lat: number, lon: number): Cafe[] {
  return elements
    .map((el): Cafe | null => {
      const pLat = el.lat ?? el.center?.lat;
      const pLon = el.lon ?? el.center?.lon;
      if (pLat == null || pLon == null) return null;
      const tags = el.tags ?? {};
      return {
        id: `${el.type}/${el.id}`,
        name: tags['name'] ?? 'İsimsiz kafe',
        lat: pLat,
        lon: pLon,
        distanceM: distanceMeters(lat, lon, pLat, pLon),
        tags,
        work: computeWorkScore(tags),
      };
    })
    .filter((c): c is Cafe => c !== null);
}
