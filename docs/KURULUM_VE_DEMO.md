# Devridaim mobil uygulaması

Devridaim, EcoLoop takımının TEKNOFEST 2026 Sıfır Atık & Döngüsel Ekonomi Yarışması için geliştirdiği Expo/React Native tabanlı mobil MVP'dir. Seçilen tema, **3.3 Tüketim Sonrası Atık İzleme ve Davranış Dönüşümü**dür.

Uygulama bugün şu akışları çalışır durumda sunar:

- Görev, kullanılabilir puan bakiyesi, yaşam boyu seviye XP'si ve günlük seri mekanizması
- Ödül detayları, kullanım noktaları haritası, puanla kullanım ve tekil kullanım kodu
- Geçmiş/gelecek seviyeleri ve bir sonraki seviyeye ilerlemeyi gösteren seviye yolculuğu
- Kamera veya galeriden atık fotoğrafı seçme
- Altı sınıflı özel model endpoint'iyle çoklu atık nesnesi ve konum kutusu tespiti
- Sunucu destekli canlı kamera taraması ve kullanıcının sonucu düzeltmesi
- Karbon, su ve doğada çözünme göstergeleri
- Atık ikonlarına dokunarak çalışan kişisel karbon kazanımı hesaplayıcısı
- Kayıtlı etki, seçili tahmin, aylık hedef ve enerji/ulaşım karşılığı görselleştirmeleri
- Doğru kutu ve teslime hazırlık yönlendirmesi
- Tanımlandı → hazırlandı → teslim edildi → doğrulandı süreç takibi
- Manuel girilmiş pilot toplama noktaları ve doluluk haritası
- Doğal dilde atık ayrıştırma chatbot'u
- Ana sayfanın sağ altında her an erişilebilen Döngü Asistanı balonu
- Cihazda kalıcı demo verisi ve internet kesintisine dayanıklı sunum modu
- Opsiyonel, API anahtarını telefondan uzak tutan gerçek yapay zekâ sunucusu

> Önemli: Harita noktaları, ödül ortakları ve çevresel katsayılar MVP gösterimi için örnek/sentetik veridir. Uygulama bunu kullanıcıya açıkça söyler. Final öncesi belediye verisi, güvenilir yaşam döngüsü kaynakları ve saha ölçümleriyle sürümlenmelidir.

## Rol bazlı demo hesapları

Uygulama açıldığında giriş ekranı hesabın rolünü belirler ve yalnızca o role ait alanları açar:

- **Bireysel kullanıcı:** `kullanici@devridaim.app` / `123456`
- **Admin:** `admin@devridaim.app` / `123456`
- **Belediye / firma:** `belediye@devridaim.app` / `123456`

Aynı ekrandaki **Kayıt Ol** sekmesinden ad, soyad, e-posta, şifre ve rol seçilerek yeni cihaz hesabı açılabilir. Kayıt tamamlanınca oturum otomatik başlar ve kullanıcı seçtiği role ait alana yönlendirilir. Yeni parolalar düz metin yerine rastgele tuzla oluşturulan SHA-256 özeti olarak cihazda saklanır; aynı e-posta ikinci kez kullanılamaz.

Bireysel kullanıcı mevcut görev, ödül, atık tanıma, süreç takibi, harita ve profil akışlarını kullanır. Admin; haritada uzun basarak toplama noktası ekleyebilir, noktaları kaldırabilir, doluluk ve kabul edilen malzemeleri güncelleyebilir, ekip ve uyarıları yönetebilir. Belediye/firma paneli; bölgesel toplama ve geri kazanım oranı, tahmini işlem/rota enerjisi, CO₂e etkisi, malzeme dağılımı, kirlilik oranı, kapasite tahmini ve rota önceliklerini gösterir.

Ana sayfadaki **Karbon etkisi** kartı kişisel etki merkezini açar. Bu sayfada plastik, metal, cam, kâğıt, organik ve atık pil ikonlarına dokunularak adet bazlı tahmini CO₂e kazanımı görülebilir. Simülatörün sonucu gerçek/doğrulanmış teslimlerden ayrı gösterilir; kullanılan değerlerin ürün başına yaklaşık MVP katsayıları olduğu sayfada açıkça belirtilir.

Demo kimlik doğrulaması ve panel göstergeleri cihaz içinde çalışır. Yarışma demosunda admin ve belediye/firma rolü kayıt sırasında seçilebilir. Üretimde bu yüksek yetkili roller davet, kurum doğrulaması veya yönetici onayı olmadan verilmemeli; hesaplar, roller ve her yazma işlemi güvenli sunucu tarafında doğrulanmalı ve kurum paneline yalnızca toplulaştırılmış, yetkilendirilmiş bölgesel veri verilmelidir.

## Neden Expo?

Bu proje kısa yarışma takvimi için Expo SDK 54 kullanır. Android ve iOS'ta tek kod tabanı sağlar; Expo Go ile QR kodu okutarak anında test edilebilir. Kamera/galeri, konum ve `react-native-maps` bileşenleri Expo Go içinde desteklenir.

Expo Go geliştirme ve hızlı jüri demosu için idealdir. Final tesliminde Expo Go'ya bağımlı kalmamak için ayrıca EAS ile bağımsız Android APK üretilmesi önerilir.

Resmî başvuru kaynakları:

- [Expo projesi oluşturma ve SDK 54 notu](https://docs.expo.dev/get-started/create-a-project/)
- [Expo Go ile QR kod üzerinden çalıştırma](https://docs.expo.dev/get-started/start-developing/)
- [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/)
- [Expo ile react-native-maps](https://docs.expo.dev/versions/latest/sdk/map-view/)

## En hızlı çalıştırma

Gerekenler:

1. Bilgisayarda güncel Node.js LTS
2. Telefonda Expo Go
3. Bilgisayar ve telefonun aynı Wi-Fi ağına bağlı olması

PowerShell açıp proje klasörüne gelin:

```powershell
cd "DevriDaim"
npm run start
```

Terminalde bir QR kod görünür.

`npm run start` komutu Windows'taki sanal ağ kartlarını eleyerek aktif Wi-Fi/Ethernet IPv4 adresini otomatik seçer. Terminalde `Devridaim LAN adresi: 192.168...` satırı görünmeli ve QR bağlantısı aynı adresi kullanmalıdır. QR'da `127.0.0.1` görünüyorsa telefon bilgisayardaki Metro sunucusuna ulaşamaz.

- Android: Expo Go'yu açın, **Scan QR code** seçeneğine dokunun ve kodu okutun.
- iPhone: Telefonun Kamera uygulamasıyla QR kodu okutun, Expo Go bağlantısını açın.
- QR bağlantısı `exp://192.168...:8081` benzeri bir LAN adresi göstermelidir. `127.0.0.1` yalnızca bilgisayarın kendisidir ve telefondan açılamaz.

Web sürümünü doğrudan başlatmak için:

```powershell
npm run web
```

Tarayıcı otomatik açılmazsa `http://localhost:8081` adresine gidin. Telefonda gerçek harita, webde ise aynı sentetik noktaları kullanan etkileşimli pilot bölge görünümü açılır.

Paketler silinmişse önce şunu çalıştırın:

```powershell
pnpm install
npm run start
```

### QR kod açılmazsa

Önce telefon ve bilgisayarın aynı Wi-Fi üzerinde olduğundan emin olun. Kurumsal veya misafir ağlarında cihazlar birbirini göremeyebilir. Bu durumda tünel modunu kullanın:

```powershell
npm run start:tunnel
```

Farklı ağlardaki cihazlarla paylaşım için önerilen komut `npm run share` komutudur. Bu komut ngrok'un geçici zaman aşımı vermesi halinde tüneli üç defaya kadar otomatik yeniden dener ve tünel kurulurken gereksiz önbellek temizliği yapmaz.

Birden fazla fiziksel ağ kartı varsa adresi elle sabitleyebilirsiniz:

```powershell
$env:DEVRI_HOST="192.168.1.26"
npm run start:clear
```

Android ve iPhone kullanıcıları aynı Wi-Fi ağında değilse sunum/paylaşım için şu komutu kullanın:

```powershell
npm run share
```

Bu komut internet üzerinden erişilebilen tünel QR'ı üretir. Bilgisayardaki terminal ve internet bağlantısı açık kaldığı sürece güncel Expo Go kullanan Android ve iPhone cihazlar QR'ı tarayarak uygulamayı açabilir. Android'de Expo Go içindeki QR tarayıcıyı, iPhone'da Kamera uygulamasını kullanın.

Eski paket önbelleği nedeniyle hata olursa:

```powershell
npm run start:clear
```

Bu komut da LAN modunda başlar. Terminalde hâlâ `127.0.0.1` görünürse çalışan Metro sürecini `Ctrl+C` ile kapatıp komutu yeniden çalıştırın. Aynı ağda olmanıza rağmen telefon bağlanamıyorsa `npm run start:tunnel` en güvenli yedek yoldur.

## Uygulamada izlenecek demo akışı

1. **Ana Sayfa** ekranında puan, günlük seri, çevresel etki ve aktif süreçleri gösterin.
2. Ortadaki **Tanı** sekmesine dokunun.
3. Fotoğraf çekin veya galeriden seçin.
4. Sonuç ekranında atık türünü, güven skorunu, çevresel göstergeleri ve doğru kutuyu gösterin.
5. Yanlış sınıflandırma ihtimaline karşı **Düzelt** ile insan doğrulamasını gösterin.
6. **Süreci başlat** ile dört adımlı takip akışına geçin.
7. Adımları ilerletip teslimi doğrulayın; puanın ve etkinin profile eklendiğini gösterin.
8. **Noktalar** sekmesinde kutu konumlarını, doluluk renklerini ve kabul edilen atık türlerini gösterin.
9. **Görevler** sekmesinde seriyi tamamlayın ve ödül puanını alın.
10. Ödül kataloğunda bir ödülü açın; kullanım noktasını haritada seçip onaylayın ve bakiye düşümüyle oluşan kullanım kodunu gösterin.
11. **Profil** sekmesindeki seviye kartını açın; tamamlanan ve gelecek seviyeleri, kalan XP'yi ve ilerleme yüzdesini gösterin.
12. Ana sayfadaki **Döngü Asistanı** ile bir ayrıştırma sorusu sorun.

Bu akış yapay zekâ anahtarı olmadan da çalışır. Sunum modu açıkça etiketlenir; bağlantı kesilse bile jüri demosu devam eder.

## Gerçek yapay zekâ sunucusunu açma

Mobil uygulama hiçbir API anahtarını içermez. Fotoğraf ve chatbot istekleri yerel bilgisayarda çalışan sunucuya gönderilir; sunucu da OpenAI Responses API'yi çağırır. Sunucu fotoğrafı dosyaya veya veri tabanına yazmaz ve API isteğinde kalıcı saklamayı kapatır.

Atık nesnesi tespiti OpenAI sınıflandırmasından bağımsız, özel eğitilmiş YOLOX-Nano
ONNX servisiyle çalışır. Eğitim, veri lisansları, Colab notebook'u ve model servisinin
kurulumu için [görüntü işleme dokümanına](../vision/README.md) bakın. Express sunucusu
`DETECTION_API_URL` üzerinden bu iç servise bağlanır; mobil istemci model servisine
doğrudan erişmez.

### 1. Sunucu ortamını hazırlayın

```powershell
cd "DevriDaim/server"
Copy-Item .env.example .env
notepad .env
```

`.env` içinde yalnız sunucuda kalacak anahtarı yazın:

```text
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=gpt-5.6-luna
PORT=8787
DETECTION_API_URL=http://127.0.0.1:8000
```

Ardından:

```powershell
npm install
npm run start
```

Şu adres tarayıcıda JSON döndürmelidir:

```text
http://localhost:8787/health
```

### 2. Telefonun sunucuyu görebilmesini sağlayın

Telefondan `localhost`, bilgisayar değildir. PowerShell'de `ipconfig` çalıştırıp Wi-Fi adaptörünün IPv4 adresini bulun. Örneğin `192.168.1.42`.

Proje kökünde mobil ortam dosyasını oluşturun:

```powershell
cd "DevriDaim"
Copy-Item .env.example .env
notepad .env
```

İçeriği bilgisayarınızın IP adresiyle güncelleyin:

```text
EXPO_PUBLIC_API_URL=http://192.168.1.42:8787
```

Expo'yu önbelleği temizleyerek yeniden başlatın:

```powershell
npm run start:clear
```

Sonuç ekranında **Gerçek AI analizi**, chatbot ekranında **AI** rozeti görünür. Bağlantı veya API hatasında uygulama otomatik olarak yerel rehbere döner.

## Bağımsız Android APK oluşturma

Expo Go yalnız geliştirme kabuğudur. Finale gitmeden önce bağımsız APK üretin:

```powershell
cd "DevriDaim"
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

İlk çalıştırmada Expo hesabı ve proje eşleştirmesi istenir. `preview` profili `eas.json` içinde APK üretecek şekilde hazırlanmıştır. Üretim öncesi uygulama simgesi, gizlilik metni, gerçek paket kimliği ve harita mağaza anahtarları ayrıca tamamlanmalıdır.

## Kod yapısı

```text
app/                    Expo Router ekranları
  (tabs)/               Ana Sayfa, Noktalar, Tanı, Görevler, Profil
  tracking/[id].tsx     Atık süreç takip ekranı
  scan-result.tsx       Fotoğraf analiz sonucu ve insan doğrulaması
  chat.tsx              Doğal dil chatbot
components/             Ortak arayüz bileşenleri
context/AppContext.tsx  Uygulama durumu ve cihazda kalıcılık
data/                   Atık profilleri, görevler ve pilot kutular
services/ai.ts          Gerçek AI / yerel demo geçiş katmanı
server/                 Anahtarı koruyan opsiyonel AI sunucusu
docs/                   Yarışma uyumu, mimari ve demo dokümanları
```

## En sık değiştirilecek yerler

- Atık türleri ve çevresel değerler: `data/wasteCatalog.ts`
- Kutu konumları ve dolulukları: `data/bins.ts`
- Görevler ve ödüller: `data/missions.ts`
- Renkler, boşluklar ve tipografi: `constants/theme.ts`
- Yerel chatbot cevapları: `services/ai.ts`
- Gerçek AI istemleri ve model: `server/src/index.ts`
- Ekranlar: `app/`

## Kontrol komutları

```powershell
npm run typecheck
npx expo-doctor
npx expo export --platform android --output-dir .\tmp\android-export --clear
```

AI sunucusu için:

```powershell
cd server
npm run typecheck
npm run start
```

## Yarışma açısından önemli sınırlar

- Finalde çalışan demo/prototip zorunludur; yalnız teorik anlatım yeterli değildir.
- Kaynak kodu, kurulum dokümanı, kullanıcı kılavuzu, mimari, veri modeli, lisans listesi, demo videosu ve çalıştırılabilir paket teslim kapsamındadır.
- Yapay zekâ modeli, lisansı, veri akışı, dış API, doğrulama, hata/yanlılık ve açıklanabilirlik açıkça beyan edilmelidir.
- Çevresel iddialar veri kaynağı, yöntem ve varsayımla birlikte verilmelidir.
- Kişisel veri ve fotoğraflar için KVKK uyumu, açık bilgilendirme, veri minimizasyonu ve silme politikası gerekir.

Bu maddelerin uygulamaya nasıl karşılandığı [Yarışma Uyumu](YARISMA_UYUMU.md), [Mimari ve Veri](MIMARI_VE_VERI.md), [Yapay Zekâ Beyanı](YAPAY_ZEKA_BEYANI.md) ve [Kütüphane/Lisans Listesi](KUTUPHANE_VE_LISANSLAR.md) belgelerinde ayrıntılıdır.
