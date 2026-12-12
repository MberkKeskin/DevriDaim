# Teknik mimari ve veri yaklaşımı

## Tasarım ilkeleri

- **Demo kesilmemeli:** API veya internet yoksa fotoğraf ve chatbot akışı yerel moda düşer.
- **Anahtar telefonda olmamalı:** Gerçek AI çağrısı yalnız sunucu üzerinden yapılır.
- **AI sonucu doğrulanabilir olmalı:** Güven skoru gösterilir; kullanıcı atık türünü düzeltebilir.
- **Çevresel iddialar ayrıştırılmalı:** Model yalnız sınıf tahmini yapar; çevresel katsayılar denetlenebilir yerel katalogdan gelir.
- **Minimum kişisel veri:** MVP kullanıcı hesabı, yüz tanıma veya hassas veri istemez.
- **Taşınabilir veri:** Atık, kutu, görev ve süreç nesneleri açık TypeScript şemalarıyla tanımlıdır.

## Veri akışı

```mermaid
flowchart LR
    U["Kullanıcı"] --> M["Expo mobil uygulama"]
    M --> L["Cihaz içi durum ve demo katalog"]
    M -->|"API adresi varsa"| S["Devridaim AI sunucusu"]
    S -->|"Anahtar yalnız sunucuda"| O["OpenAI Responses API"]
    O --> S
    S -->|"Atık sınıfı + güven + gerekçe"| M
    M --> C["Denetlenebilir çevresel katsayı kataloğu"]
    M --> T["Süreç, görev, puan ve harita"]
    S -. "Fotoğraf kalıcı yazılmaz" .-> X["İstek bitince bellekten çıkar"]
```

## Mobil katman

- Expo SDK 54, React Native ve TypeScript
- Expo Router ile sekme ve detay ekranları
- ImagePicker ile kamera ve galeri
- `react-native-maps` ve Expo Location ile pilot harita
- AsyncStorage ile cihazda demo kalıcılığı
- Expo Haptics ile işlem geri bildirimi
- `services/ai.ts` ile gerçek AI / demo / hata sonrası yerel dönüş modu

Ana durum `context/AppContext.tsx` içindedir. Sunucu, harita veya katalog değişse bile ekranların veri sözleşmesi korunur.

## Sunucu katmanı

`server/src/index.ts` iki REST uç noktası sunar:

| Yöntem ve yol | Girdi | Çıktı | Veri saklama |
|---|---|---|---|
| `GET /health` | Yok | Sunucu ve AI yapılandırma durumu | Yok |
| `POST /api/waste/analyze` | Base64 görüntü ve MIME türü | Atık sınıfı, güven, kısa gerekçe | Yok |
| `POST /api/chat` | Mesaj ve son 8 kısa konuşma turu | Türkçe yardımcı yanıt | Yok |

Görüntü için boyut ve MIME sınırı vardır. Model çıktısı Zod ile izin verilen altı sınıfa göre doğrulanır. Geçersiz veya boş model çıktısı mobil uygulamaya başarı olarak iletilmez; mobil katman yerel güvenli moda geçer.

Varsayılan model `gpt-5.6-luna`dır ve `.env` ile değiştirilebilir. Model yalnız sınıflandırma ve kısa rehber yanıt üretir. Çevresel sayı üretmesine izin verilmez.

## Temel veri nesneleri

### WasteProfile

- Sabit anahtar ve görünen ad
- Atık kategorisi ve doğru kutu
- Karbon, su ve çözünme göstergeleri
- Hazırlık adımları ve güvenlik uyarısı
- Görsel renk/ikon meta verisi

### TrackedWaste

- Yerel kayıt kimliği
- Atık türü
- Fotoğraf URI'si
- Oluşturma/güncelleme zamanı
- Durum: `identified`, `prepared`, `delivered`, `verified`
- Kazanılan puan ve karbon göstergesi
- Sonucun gerçek AI, demo veya hata sonrası yerel moddan gelmesi

### CollectionBin

- Pilot nokta kimliği, adı ve adres etiketi
- Enlem ve boylam
- Doluluk yüzdesi ve durum
- Kabul edilen atık türleri
- Manuel güncelleme etiketi ve örnek mesafe

### Mission ve UserStats

- Hedef, ilerleme, tamamlanma, ödül ve talep durumu
- Puan, seri, doğrulama sayısı, atık sayısı ve çevresel gösterge toplamı

## Güvenlik ve KVKK kontrol listesi

Mevcut MVP:

- API anahtarı mobil pakete girmez.
- `.env` dosyaları Git'e alınmaz.
- Sunucu fotoğrafı diske veya veri tabanına yazmaz.
- AI isteği kalıcı saklama kapalı gönderilir.
- Demo harita ve kullanıcı verisi sentetiktir.
- Yüz veya kimlik çıkarmaya yönelik model istemi yoktur.

Pilot öncesi tamamlanması gerekenler:

- Açık aydınlatma metni ve gerekiyorsa açık rıza
- Saklama/silme süresi ve kullanıcı silme talebi akışı
- HTTPS, kimlik doğrulama, oran sınırı ve kötüye kullanım koruması
- Kurum/rol bazlı erişim ve denetim günlüğü
- Fotoğrafta insan/yüz algılanırsa yükleme öncesi kırpma veya maskeleme
- Bakanlık verisini üçüncü taraf modele göndermeyi teknik politika ile engelleme
- Veri işleyen/işleyen taraf sözleşmeleri ve veri yerleşimi değerlendirmesi

## Çevresel etki yöntemi

Mobil model şu aşamada `carbonKg`, `waterLiters` ve `decomposition` alanlarını örnek gösterge olarak kullanır. Final sürümünde her katsayı kaydı şu alanlara genişletilmelidir:

```text
factor_id
material_type
functional_unit
value
unit
geography
valid_from / valid_to
source_title
source_url_or_reference
methodology
assumptions
uncertainty_range
version
```

Kullanıcıya tek kesin sayı yerine gerekirse aralık gösterilmelidir. Gerçek etki, atığın ağırlığı ve yerel işlem senaryosuyla hesaplanmalıdır. Davranış etkisi için en az şu metrikler tutulmalıdır:

- Fotoğraf analizinden sonra doğru kutuya yönelme oranı
- Kullanıcı düzeltme oranı ve sınıf bazlı hata matrisi
- Süreci başlatanların doğrulanmış teslime dönüşme oranı
- 7 ve 30 günlük devamlılık
- Görev tamamlamanın sonraki teslim davranışına etkisi
- Pilot kutu taşma/doluluk olaylarının azalması

## Üretim mimarisine geçiş

1. Yerel AsyncStorage yerine kullanıcıya bağlı PostgreSQL/Supabase benzeri bir servis
2. Fotoğrafı işlemden önce küçültme ve güvenli geçici nesne depolama
3. Kimlik doğrulama, anonim olay kimliği ve rol tabanlı kurum paneli
4. Kutu güncelleme API'si; manuel görevli, belediye sistemi veya IoT kaynağı
5. AI model sürümü, istem sürümü ve insan düzeltmesini birlikte kaydetme
6. Çevresel katsayı servisi ve kaynak sürümleme
7. REST/JSON dışa aktarım ve kamu sistemleri için açık entegrasyon sözleşmesi
