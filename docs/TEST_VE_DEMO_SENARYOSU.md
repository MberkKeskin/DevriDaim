# Test ve jüri demo senaryosu

## 3 dakikalık kesintisiz demo

### 0:00–0:25 — Problem ve ana ekran

“Tüketici atığını kutuya bıraktıktan sonra süreci göremiyor; doğru ayrıştırma davranışı da sürekli hale gelmiyor.” Ana ekranda seri, görev, aktif süreç ve ölçülebilir etkiyi gösterin.

### 0:25–1:15 — Fotoğraf ve açıklanabilir sonuç

Tanı sekmesinde temiz bir PET şişe fotoğrafı çekin. Tür, güven skoru, karbon/su/çözünme göstergeleri ve sarı kutu yönlendirmesini gösterin. “Düzelt” düğmesiyle insan denetimini vurgulayın.

### 1:15–1:55 — Süreç ve doğrulama

Süreci başlatın. Hazırlama, teslim ve doğrulama adımlarını ilerletin. Puanın ve karbon göstergesinin profile eklendiğini gösterin.

### 1:55–2:25 — Akıllı şehir katmanı

Noktalar sekmesinde dolu ve uygun kutuları, kabul edilen türleri ve manuel güncelleme zamanını gösterin. “Bugün manuel; yarın belediye/IoT API'sine açık” mesajını verin.

### 2:25–2:50 — Davranış dönüşümü

Görevler ekranında altı günlük serinin yedinci gününü tamamlayın, ödülü alın. Amaç indirim dağıtmak değil, tekrar davranışını ölçmek ve güçlendirmektir.

### 2:50–3:00 — Kapanış

Chatbot'a kısa bir atık ayrıştırma sorusu sorun ve şu cümleyle bitirin: “Devridaim atığı tanımadan doğrulanmış davranışa, bireysel davranıştan kent operasyon verisine uzanan kapalı bir döngüdür.”

## Demo öncesi kontrol listesi

- Telefon şarjı en az %60
- Expo Go ve ayrıca bağımsız APK hazır
- Telefon uçak moduna alındığında sunum modunun çalıştığı test edilmiş
- Kullanılacak üç örnek fotoğraf galeride yedekli
- AI sunucusu kullanılacaksa aynı Wi-Fi, doğru bilgisayar IPv4 adresi ve `/health` yanıtı kontrol edilmiş
- Ekran kaydı/demo videosu çevrimdışı yedek olarak bilgisayarda
- Haritadaki noktaların sentetik olduğu sunumda söyleniyor
- Çevresel sayıların yaklaşık gösterge olduğu gizlenmiyor
- Kaynak kodu ve kurulum adımları temiz bir klasörde denenmiş

## Kabul testleri

| Test | Beklenen sonuç |
|---|---|
| Uygulama API adresi olmadan açılır | Tüm temel ekranlar çalışır, rozet “Sunum modu” der |
| Kameradan fotoğraf çekilir | Kullanıcı izni istenir; sonuç ekranına geçilir |
| Galeriden fotoğraf seçilir | Sonuç ekranında fotoğraf ve tahmin görünür |
| Kullanıcı türü düzeltir | Metrikler ve hazırlık adımları seçilen türle değişir |
| Süreç dört adıma ilerletilir | Son adımda +80 puan ve etki profiline eklenir |
| Görev tamamlanır ve ödül alınır | Puan yalnız bir kez eklenir |
| Uygulama kapatılıp açılır | AsyncStorage içindeki demo durumu korunur |
| Kutu filtresi seçilir | Harita işaretleri seçilen doluluk durumuna göre süzülür |
| Konum izni reddedilir | Açıklayıcı hata gösterilir, harita kullanılabilir kalır |
| AI sunucusu kapalıyken adres tanımlıdır | Mobil akış yerel tahmine döner ve bunu etiketler |
| `/api/chat` anahtarsız çağrılır | Sunucu 503 döner; mobil yerel rehberi kullanır |
| Geçersiz/çok büyük görsel isteği | Sunucu 400 döner, veri saklanmaz |

## Bu repoda çalıştırılmış teknik kontroller

- Mobil TypeScript: hatasız
- Sunucu TypeScript: hatasız
- Expo Doctor: 18/18 kontrol geçti
- Android Metro/Expo export: başarıyla paketlendi
- Sunucu `/health`: başarılı
- AI anahtarı yokken `/api/chat`: beklenen 503 ve mobilde yerel geri dönüş

Gerçek cihaz kamera, GPS ve harita testi kullanıcı telefonunda ayrıca yapılmalıdır; bu kontroller bilgisayar içindeki paketleme doğrulamasının yerini tutmaz.
