import type { WorkScore } from '../types';

/**
 * OpenStreetMap etiketlerinden "laptopla çalışmaya uygunluk" puanı çıkarır.
 * Kullanılan etiketler:
 *  - internet_access (wlan / yes / wifi / no)  -> Wi-Fi
 *  - socket:* veya power_supply                -> priz
 *  - opening_hours                              -> uzun açık kalma
 *  - amenity=coworking_space                    -> doğrudan çalışma alanı
 *  - cuisine / brand                            -> zincir kahveciler genelde uygun
 * Veri eksikse "unknown" döner; puan yalnızca bilinen bilgilerden artar/azalır.
 */
const WORK_FRIENDLY_BRANDS = [
  'starbucks', 'kahve dünyası', 'espressolab', 'gloria jean', 'caribou', 'costa',
  'tchibo', 'coffee lab', 'mackbear', 'walter', 'petra', 'kronotrop', 'federal',
];

export function computeWorkScore(tags: Record<string, string>): WorkScore {
  let score = 40;
  const reasons: string[] = [];

  // Wi-Fi
  const ia = (tags['internet_access'] ?? '').toLowerCase();
  let wifi: WorkScore['wifi'] = 'unknown';
  if (['wlan', 'yes', 'wifi', 'wired', 'terminal'].includes(ia)) {
    wifi = 'yes';
    score += 30;
    reasons.push(tags['internet_access:fee'] === 'yes' ? 'Wi-Fi (ücretli)' : 'Wi-Fi var');
  } else if (ia === 'no') {
    wifi = 'no';
    score -= 30;
    reasons.push('Wi-Fi yok');
  }

  // Priz
  let outlets: WorkScore['outlets'] = 'unknown';
  const socketKeys = Object.keys(tags).filter((k) => k.startsWith('socket:'));
  const power = (tags['power_supply'] ?? '').toLowerCase();
  if (power === 'yes' || socketKeys.some((k) => tags[k] !== 'no' && tags[k] !== '0')) {
    outlets = 'yes';
    score += 20;
    reasons.push('Priz var');
  } else if (power === 'no') {
    outlets = 'no';
    score -= 10;
    reasons.push('Priz yok');
  }

  if (tags['amenity'] === 'coworking_space') {
    score += 25;
    reasons.push('Ortak çalışma alanı');
  }

  const name = `${tags['brand'] ?? ''} ${tags['name'] ?? ''}`.toLowerCase();
  if (WORK_FRIENDLY_BRANDS.some((b) => name.includes(b))) {
    score += 10;
    reasons.push('Çalışmaya uygun bilinen zincir');
  }

  const oh = tags['opening_hours'] ?? '';
  if (oh === '24/7' || /2[2-4]:00|0[0-2]:00/.test(oh)) {
    score += 5;
    reasons.push('Geç saate kadar açık');
  }

  if (tags['laptop'] === 'no' || tags['laptop'] === 'limited') {
    score -= 25;
    reasons.push('Laptop kısıtlı');
  }

  return { score: Math.max(0, Math.min(100, score)), wifi, outlets, reasons };
}
