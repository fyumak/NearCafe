# ☕ Çalışma Kafeleri (MVP)

Anlık konumunu alır, çevrendeki kafeleri (ve ortak çalışma alanlarını) listeler ve her birine
**laptopla çalışmaya uygunluk puanı (0-100)** verir.

## Web'de kullanma (QR kod gerekmez)
Canlı adres: **https://fyumak.github.io/NearCafe/**
Tarayıcı konum izni isteyecek; izin verince yakındaki kafeler listelenir.
`main` dalına her push'ta GitHub Actions web sürümünü derleyip GitHub Pages'e yayınlar
(`.github/workflows/deploy-web.yml`).

Yerelde web: `npx expo start --web`

## Telefonda çalıştırma
```bash
npm install
npx expo start        # telefondaki Expo Go ile QR kodu okut
```

## Teknoloji
- **Expo SDK 58 / React Native + TypeScript** → tek kodla iOS, Android ve web (react-native-web)
- **expo-location** → (web'de tarayıcının konum API'si) izin + canlı konum takibi (300 m hareket edince liste yenilenir)
- **OpenStreetMap Overpass API** → ücretsiz, API anahtarı yok

## Uygunluk puanı nasıl hesaplanıyor? (`src/utils/workScore.ts`)
| Sinyal (OSM etiketi) | Etki |
|---|---|
| `internet_access=wlan/yes` | +30 (Wi-Fi) |
| `internet_access=no` | −30 |
| `socket:*` / `power_supply=yes` | +20 (priz) |
| `amenity=coworking_space` | +25 |
| Bilinen zincir (Starbucks, Kahve Dünyası, Espressolab…) | +10 |
| Geç saate kadar açık | +5 |
| `laptop=no/limited` | −25 |

Başlangıç puanı 40. OSM'de Wi-Fi/priz bilgisi birçok kafede eksik olduğundan bu bilgiler "❔" görünür.

## Sonraki adımlar
- Google Places API ile yorum puanı ve yorumlarda "wifi / priz / laptop" geçişleri (API anahtarı ve faturalandırma gerekir)
- Harita görünümü (react-native-maps)
- Kullanıcıların "Wi-Fi var / priz var" işaretleyebilmesi (kendi küçük backend'imiz)
