# Doğrudan kütüphane ve lisans listesi

Bu liste 4 Ağustos 2026 tarihinde kurulu doğrudan bağımlılıkların `package.json` lisans alanlarından çıkarılmıştır. Dolaylı bağımlılıkların tam lisans dökümü final tesliminde kilit dosyasından otomatik üretilmeli ve her sürümde yenilenmelidir.

## Mobil uygulama

| Paket | Sürüm | Lisans |
|---|---:|---|
| `@expo/vector-icons` | 15.1.1 | MIT |
| `@react-native-async-storage/async-storage` | 2.2.0 | MIT |
| `expo` | 54.0.36 | MIT |
| `expo-constants` | 18.0.13 | MIT |
| `expo-font` | 14.0.12 | MIT |
| `expo-haptics` | 15.0.8 | MIT |
| `expo-image-picker` | 17.0.11 | MIT |
| `expo-linking` | 8.0.12 | MIT |
| `expo-location` | 19.0.8 | MIT |
| `expo-router` | 6.0.24 | MIT |
| `expo-status-bar` | 3.0.9 | MIT |
| `react` | 19.1.0 | MIT |
| `react-dom` | 19.1.0 | MIT |
| `react-native` | 0.81.5 | MIT |
| `react-native-gesture-handler` | 2.28.0 | MIT |
| `react-native-maps` | 1.20.1 | MIT |
| `react-native-safe-area-context` | 5.6.2 | MIT |
| `react-native-screens` | 4.16.0 | MIT |
| `react-native-web` | 0.21.2 | MIT |

## AI sunucusu

| Paket | Sürüm | Lisans |
|---|---:|---|
| `cors` | 2.8.6 | MIT |
| `dotenv` | 17.4.2 | BSD-2-Clause |
| `express` | 5.2.1 | MIT |
| `openai` | 7.4.0 | Apache-2.0 |
| `zod` | 4.4.3 | MIT |

## Harici hizmet ve veri notları

- OpenAI modeli repo içinde dağıtılmaz. Kullanım, API hizmet koşulları ve seçilen hesabın veri politikalarına tabidir.
- Harita görüntüsü Android'de Google Maps, iOS'ta Apple Maps veya yapılandırmaya göre Google Maps üzerinden gelebilir. Mağaza dağıtımında ilgili platform koşulları ve API anahtarı kuralları ayrıca karşılanmalıdır.
- `data/bins.ts` içindeki pilot konum/doluluk kayıtları sentetiktir ve açık veri seti sayılmaz.
- `data/wasteCatalog.ts` içindeki çevresel göstergeler MVP örneğidir; kaynak veri seti olarak sunulmamalıdır.
- TEKNOFEST/Bakanlık tarafından daha sonra sağlanacak veri setlerinin hakkı ve kullanım sınırı ayrı beyan edilmelidir.

## Final teslim kontrolü

1. Kilit dosyalarındaki tüm dolaylı bağımlılıklar için lisans raporu üretin.
2. MIT, BSD ve Apache lisans metinlerini `THIRD_PARTY_NOTICES` çıktısına ekleyin.
3. Attribution isteyen veri, ikon, model veya API varsa uygulama içi ve doküman içi atfı tamamlayın.
4. GPL/AGPL veya ticari kullanımı sınırlı yeni bir bileşen eklenirse takım içinde lisans incelemesi yapmadan teslim etmeyin.
5. Her paket yükseltmesinden sonra sürüm ve lisans listesini güncelleyin.
