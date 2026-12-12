# TEKNOFEST 2026 yarışma uyumu

Bu belge, `TEKNOFEST-2026_YARISMA_TEKNIK_SARTNAME...pdf`, `Apply_30-07-2026.pdf` ve `sıfır_atık_3_1_SH8EA.docx` dosyalarının incelenmesiyle hazırlanmıştır. Proje adı **Devridaim**, takım adı **EcoLoop**, tema **3.3 Tüketim Sonrası Atık İzleme ve Davranış Dönüşümü**dür.

## Kaynaklardan çıkan ana sonuç

Jürinin beklediği şey yalnız atığı tanıyan bir mobil ekran değildir. Devridaim'in güçlü olması için aynı demoda şu zinciri göstermesi gerekir:

```text
Atığı tanı → kullanıcıya açıklama sun → doğru davranışı yönlendir
→ teslimi izle → doğrula → ödüllendir → bölgesel veriye dönüştür
```

Şartnamenin 3.3 maddesindeki beş beklentinin karşılığı şöyledir:

| Tema beklentisi | Devridaim karşılığı | Mevcut durum |
|---|---|---|
| Bireysel ve kurumsal atık üretimini takip | Yerel kullanıcı istatistikleri, atık kayıtları ve dört aşamalı süreç | Çalışıyor |
| Davranış yönlendirme ve geri dönüşümü teşvik | Hazırlık adımları, doğru kutu, seri, görev ve puan | Çalışıyor |
| Veri analitiği ve yapay zekâ | Fotoğraf analizi, güven skoru, insan düzeltmesi, chatbot | Demo + opsiyonel gerçek AI |
| Ödül mekanizmaları | Puan, görev tamamlama, seri ve örnek ödül kataloğu | Çalışıyor; partnerler sentetik |
| Akıllı şehir entegrasyonu | Manuel kutu konumu, doluluk, kabul edilen atık türü ve yol tarifi | Pilot demo |

## Ön değerlendirme stratejisi

Şartnamedeki ön eleme ağırlıkları:

- Teknik yeterlilik ve işlevsellik: %40
- Tema ile uyum ve kamuya katkı potansiyeli: %35
- Özgünlük ve yenilikçilik: %25

Bu nedenle ön değerlendirme raporunda özellik listesi vermek yerine aşağıdaki kanıtlar kullanılmalıdır:

1. Android telefonda çalışan QR demo ve bağımsız Android paketleme testi
2. Fotoğraf → tahmin → insan düzeltmesi → süreç → doğrulama uçtan uca akışı
3. İnternet/API kesilince yerel sunum moduna düşen hata toleransı
4. Belediye için kutu doluluk ve yoğunluk verisine dönüşebilecek açık veri modeli
5. Kullanıcı davranışını ölçmek için seri devamlılığı, görev tamamlama ve doğrulanmış teslim metrikleri
6. Yapay zekâ sonucunun güven skoru ve kullanıcı düzeltmesiyle açıklanabilir/denetlenebilir olması

## Final puanlamasına hazırlık

Final ağırlıkları:

- Teknik yeterlilik ve işlevsellik: %35
- Tema ile uyum ve kamuya katkı potansiyeli: %30
- Sunum kalitesi ve proje anlatımı: %15
- Özgünlük ve yenilikçilik: %20

Sunumun ana cümlesi şu olabilir:

> Devridaim, atığı yalnız tanımaz; doğru ayrıştırma davranışını oluşturur, teslim sürecini görünür kılar ve doğrulanmış bireysel hareketleri belediyenin karar verisine dönüştürür.

Özgün değer önerisi, tek tek özelliklerden çok bu kapalı döngüdür. Fotoğraf tanıma veya puan tek başına kolay kopyalanabilir; tanıma + insan düzeltmesi + süreç kanıtı + davranış metriği + kent operasyon verisi birleşimi daha savunulabilir bir farklılaştırıcıdır.

## Ön değerlendirme raporunun 15 bölümü

DOCX şablonunda beklenen alanlar ve bu repodan alınabilecek kanıtlar:

1. **Kısa özet, 10 puan, en fazla 300 kelime:** Başvuru metnini daha ölçülebilir hale getirin.
2. **Problem, 10 puan, en fazla 500 kelime:** Yanlış ayrıştırma, görünmeyen tüketim sonrası süreç ve davranış sürekliliği problemi.
3. **Çözüm yaklaşımı, 10 puan, en fazla 600 kelime:** Uçtan uca kullanıcı akışını anlatın.
4. **Yenilikçi yön ve benzersiz değer, 10 puan, en fazla 500 kelime:** Kapalı davranış ve veri döngüsü.
5. **Teknolojiler, 5 puan:** Expo/React Native, TypeScript, AsyncStorage, harita/konum, görüntü girişi, REST ve opsiyonel multimodal model.
6. **Teknik mimari, 8 puan, en fazla 500 kelime:** `MIMARI_VE_VERI.md` belgesini temel alın.
7. **Geliştirme seviyesi, 8 puan:** Çalışan mobil MVP, AI adaptörü, harita ve süreç takibi; gerçek saha ve backend kalıcılığı plan aşamasında.
8. **Bugüne kadar tamamlananlar, 5 puan:** Kaynak analizi, UI, veri modeli, Android bundle, tip ve Expo doktor testleri.
9. **Gerçek hayat uygulaması, 8 puan, en fazla 500 kelime:** Kampüs veya belediye pilotu üzerinden somut persona ve gün akışı.
10. **Beklenen etki, 8 puan:** Atık azaltımı, kaynak verimliliği, karbon, ekonomik ve toplumsal faydayı yöntemli metriklerle verin.
11. **Ölçeklenebilirlik, 5 puan:** REST API, taşınabilir veri modeli, çok kurumlu yapı ve yeni atık profili ekleme kolaylığı.
12. **Riskler ve B planları, 5 puan:** AI hatası → insan düzeltmesi; API kesintisi → yerel mod; sahte teslim → QR/görevli doğrulaması; doluluk verisi yok → manuel görevli girişi.
13. **Takım yetkinliği, 4 puan:** Her üyenin okul/bölüm ve somut sorumluluğu takım tarafından tamamlanmalı.
14. **Takvim, 4 puan:** Rapor, mentorluk, sunum ve final teslimine göre haftalık kabul kriterleri.
15. **Ek açıklamalar:** Veri kaynağı, etik yaklaşım, lisans ve pilot iş birliği niyetleri.

Şablon, biçimine uymayan raporların değerlendirmeye alınmayacağını açıkça söylüyor. Bu nedenle metinler doğrudan özgün DOCX şablonuna yerleştirilmeli, başlıklar ve sayfa yapısı korunmalıdır.

## Kritik teknik ve hukuki gereksinimler

Şartnamenin 10.3–10.9 maddeleri uygulamayı doğrudan etkiliyor:

- Bağımsız ortamda kurulabilir ve çalıştırılabilir proje
- Kaynak kodu, kurulum dokümanı, kullanıcı kılavuzu, teknik mimari, veri modeli, lisans listesi, demo videosu ve çalıştırılabilir paket
- Tüm açık kaynak, API, model ve veri setlerinin lisans beyanı
- AI modeli, lisansı, eğitim/veri kaynağı, dış API, çıktı doğrulama, hata/yanlılık ve açıklanabilirlik beyanı
- Bakanlık verisini açık izin olmadan üçüncü taraf AI hizmetine göndermeme
- Yarışma sonrası Bakanlık verisini belirtilen sürelerde tüm ortamlardan silme
- Demo ortamında anonim, sentetik veya maskelenmiş veri kullanma
- Bileşen, veri akışı, API, rol, veri tabanı, entegrasyon ve ölçeklenebilirlik dokümantasyonu
- Çevresel faydayı varsayım, yöntem ve veri kaynağıyla ölçme

Bu nedenle mevcut uygulama sentetik harita ve demo metriklerini açıkça etiketler. Bakanlık daha sonra veri sağlarsa, bu veri varsayılan olarak OpenAI veya başka bir üçüncü taraf servise gönderilmemelidir.

## Kaynaklardaki iki tutarsızlık

Şartnamede operasyon sırasında teyit edilmesi gereken iki çelişki var:

1. Bir yerde en fazla 15 takım/75 finalist kişi, başka bir yerde ilk 10 proje ifadesi kullanılıyor.
2. Erken bölümde final sunumu 5 dakika denirken, 5.4 maddesinde 7 dakika sunum + 3 dakika soru-cevap yazıyor.

Mentor veya yarışma komitesinden yazılı güncel bilgi alınmalı; sunum şimdilik 7 dakikaya sığacak, ilk 5 dakikada ana hikâyeyi bitirecek şekilde hazırlanmalıdır.

## Bir sonraki geliştirme öncelikleri

1. Çevresel katsayıları güvenilir veri kaynakları ve sürüm bilgisiyle değiştirme
2. Gerçek bir pilot bölge ve belediye/üniversite iş birliği
3. Kutu doluluk verisi için görevli paneli veya IoT adaptörü
4. QR kod veya görevli onaylı teslim doğrulaması
5. Anonim olay analitiği: görev tamamlama, 7/30 günlük devamlılık, düzeltme oranı
6. Erişilebilirlik, düşük bağlantı ve farklı Android cihaz testleri
7. Bağımsız APK, demo videosu ve kurulum dokümanının temiz bir bilgisayarda doğrulanması
