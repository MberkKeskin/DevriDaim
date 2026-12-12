# DevriDaim ♻️

**Atığını tanı. Doğru noktaya ulaştır. Döngüyü tamamla.**

![Expo SDK 54](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-Apache%202.0-green)

DevriDaim, **EcoLoop** takımının **TEKNOFEST 2026 Sıfır Atık ve Döngüsel Ekonomi** çalışması kapsamında geliştirdiği mobil uygulama prototipidir. Tüketim sonrası atıkların tanınmasını, doğru toplama noktasına yönlendirilmesini ve geri dönüşüm alışkanlığının görevler ve ödüllerle desteklenmesini tek bir akışta birleştirir.

Android, iOS ve web için geliştirilen uygulama; bireysel kullanıcı, saha yöneticisi ve belediye/firma olmak üzere üç farklı rol sunar.

[Hızlı başlangıç](#hızlı-başlangıç) · [Demo hesapları](#demo-hesapları) · [Mimari](#mimari) · [Dokümantasyon](#dokümantasyon)

## Neler sunuyor?

| Alan | Özellikler |
| --- | --- |
| **Atık tanıma** | Kamera ve galeriden fotoğraf, altı sınıflı nesne tespiti, güven skoru, konum kutuları ve kullanıcı düzeltmesi |
| **Canlı tarama** | Sunucu destekli kamera analizi ve ardışık karelerde doğrulama |
| **Süreç takibi** | Tanımlandı → hazırlandı → teslim edildi → doğrulandı adımları |
| **Toplama noktaları** | Konum, kabul edilen malzemeler ve doluluk durumuyla pilot harita |
| **Görev ve ödüller** | Günlük seri, puan bakiyesi, seviye/XP, ödül kataloğu ve kullanım kodu |
| **Çevresel etki** | Tahmini karbon ve su göstergeleri, kişisel etki hesaplayıcısı ve hedefler |
| **Döngü Asistanı** | Türkçe atık ayrıştırma rehberi; isteğe bağlı yapay zekâ bağlantısı |
| **Saha yönetimi** | Nokta ve doluluk yönetimi, ekipler, bakım, operasyon ve fotoğraf doğrulama ekranları |
| **Kurum paneli** | Bölgesel geri kazanım, malzeme dağılımı, kapasite ve rota önceliği göstergeleri |
| **Demo modu** | Cihazda kalıcı veriler ve API bağlantısı olmadan gösterilebilen temel akışlar |

**Desteklenen atık sınıfları:** PET plastik şişe, alüminyum içecek kutusu, cam, kâğıt/karton, organik atık ve taşınabilir atık pil.

> Bu depo bir **MVP / yarışma prototipidir**. Harita noktaları, ödül ortakları, kurum göstergeleri ve çevresel katsayılar örnek verilerdir. Görsel tanıma modelinin çıktıları kullanıcı doğrulaması gerektirebilir. Demo modunda üretilen sonuçlar gerçek model ölçümü veya doğrulanmış geri dönüşüm kaydı sayılmaz.

## Hızlı başlangıç

### Gereksinimler

- Node.js 20.19.4 veya üzeri (Expo SDK 54 için)
- pnpm (depoda mobil uygulama ve sunucu için kilit dosyaları bulunur)
- Mobil deneme için projenin SDK sürümüyle uyumlu Expo Go veya geliştirme derlemesi
- LAN bağlantısı için telefon ve bilgisayarın aynı ağda olması

```bash
git clone https://github.com/MberkKeskin/DevriDaim.git
cd DevriDaim
pnpm install --frozen-lockfile
pnpm start
```

Terminaldeki QR kodunu uyumlu Expo Go ile açın. Başlatma betiği uygun yerel ağ adresini otomatik seçer. Temel demoyu açmak için `.env` dosyası veya API anahtarı gerekmez.

Web üzerinden denemek için:

```bash
pnpm web
```

Ağ erişimi sorunlarında:

```bash
pnpm share          # İnternet üzerinden tünel paylaşımı
pnpm start:clear    # Metro önbelleğini temizleyerek başlatma
```

Mobilde yerel harita, webde pilot noktaları gösteren etkileşimli harita bileşeni kullanılır. Ayrıntılı bağlantı ve demo adımları [Kurulum ve Demo](docs/KURULUM_VE_DEMO.md) belgesindedir.

## Demo hesapları

| Rol | E-posta | Demo parolası |
| --- | --- | --- |
| Bireysel kullanıcı | `kullanici@devridaim.app` | `123456` |
| Saha yöneticisi | `admin@devridaim.app` | `123456` |
| Belediye / firma | `belediye@devridaim.app` | `123456` |

Bu hesaplar cihaz içindeki demo akışına aittir. Kayıt ekranından yerel hesap da oluşturulabilir. Üretim kullanımı için sunucu tarafında kimlik doğrulama ve rol yetkilendirmesi gerekir.

**Önerilen demo:** Giriş yap → atık fotoğrafı seç → sonucu doğrula/düzelt → süreci başlat → teslim adımlarını tamamla → puan ve etkiyi incele → toplama noktalarını ve ödülleri göster.

## Mimari

```mermaid
flowchart TD
    U["Kullanıcı / Yönetici / Kurum"] --> M["Expo · React Native · Expo Router"]
    M <--> L["AsyncStorage · Yerel demo verileri"]
    M -->|"EXPO_PUBLIC_API_URL"| S["Express + TypeScript API :8787"]
    S -->|"Atık nesnesi tespiti"| V["FastAPI + ONNX Runtime :8000"]
    V --> W["YOLOX-Nano · 6 sınıf"]
    S -->|"İsteğe bağlı asistan ve görsel analiz"| A["OpenAI Responses API"]
    M --> C["Atık kataloğu · Görevler · Ödüller · Pilot harita"]
```

Mobil uygulama API anahtarı içermez. Özel nesne tespit servisine Express üzerinden erişir; OpenAI anahtarı yalnız sunucuda tutulur. Harici servisler kapalıyken temel demo ve yerel rehber akışları kullanılabilir.

### İsteğe bağlı API sunucusu

Ayrı bir terminalde:

```bash
cd server
pnpm install --frozen-lockfile
```

`server/.env.example` dosyasını `server/.env` olarak kopyalayın. OpenAI özelliklerini kullanacaksanız `OPENAI_API_KEY` değerini ve hesabınızda erişilebilir bir `OPENAI_MODEL` ayarını girin.

```bash
pnpm start
```

Sağlık kontrolü: `http://localhost:8787/health`.

Mobil uygulamanın kökünde `.env.example` dosyasını `.env` olarak kopyalayın ve bilgisayarınızın LAN adresini yazın:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.100:8787
```

Ardından mobil uygulamayı `pnpm start:clear` ile yeniden başlatın. Telefonda `localhost` telefonun kendisini gösterir; bilgisayarınızın adresini kullanın.

### Görüntü işleme servisi

YOLOX-Nano modeli `416 × 416` girişle altı atık sınıfını tespit eder. Eğitim notebook'ları, veri hazırlama, değerlendirme ve servis kaynak kodu `vision/` altındadır.

**Model ağırlıkları ve eğitim veri setleri depoya dahil değildir.** Ağırlıklar hazırsa `vision/models/devridaim_yolox_nano.onnx` yoluna yerleştirin. Yeniden eğitim ve veri lisansları için [görüntü işleme kılavuzunu](vision/README.md) inceleyin.

```bash
docker build -f vision/service/Dockerfile -t devridaim-detector vision
docker run --rm -p 8000:8000 -e DEVRIDAIM_MODEL_VERSION=20260821-nano416-v21 devridaim-detector
```

Express sunucusunun `.env` ayarı:

```dotenv
DETECTION_API_URL=http://127.0.0.1:8000
```

V2.1 eğitim çalışmasının kayıtlı test sonuçları: **mAP@0.50:0.95 = 0,4181**, **mAP@0.50 = 0,5692**. Bunlar depodaki [ölçüm kaydına](vision/artifacts/metrics.json) ve [model kartına](vision/artifacts/MODEL_CARD.md) dayanır; her ortam ve görüntü için performans garantisi değildir.

## Proje yapısı

```text
app/          Expo Router ekranları ve rol tabanlı akışlar
components/   Ortak arayüz, harita ve tespit bileşenleri
context/      Uygulama durumu, hesaplar ve saha iş akışları
constants/    Tema ve tasarım sabitleri
data/         Atık kataloğu, pilot noktalar, görevler ve demo hesapları
services/     AI istemcisi ve demo/gerçek servis geçişi
types/        Paylaşılan TypeScript veri sözleşmeleri
scripts/      Expo LAN ve tünel başlatma betikleri
server/       Express API ve isteğe bağlı OpenAI entegrasyonu
vision/       Model eğitimi, ONNX servisi ve değerlendirme kayıtları
docs/         Mimari, kurulum, demo ve proje belgeleri
```

## Geliştirme ve kontroller

```bash
pnpm typecheck
pnpm exec expo-doctor
```

Sunucu için `server/` klasöründe `pnpm typecheck` çalıştırın.

Android APK hazırlamak için `eas.json` içindeki `preview` profili kullanılabilir:

```bash
pnpm dlx eas-cli build --platform android --profile preview
```

Bu adım Expo hesabı ve EAS proje yapılandırması gerektirir.

## Dokümantasyon

- [Kurulum ve demo akışı](docs/KURULUM_VE_DEMO.md)
- [Teknik mimari ve veri yaklaşımı](docs/MIMARI_VE_VERI.md)
- [Yarışma uyumu ve teslim kapsamı](docs/YARISMA_UYUMU.md)
- [Yapay zekâ kullanım beyanı](docs/YAPAY_ZEKA_BEYANI.md)
- [Test ve demo senaryosu](docs/TEST_VE_DEMO_SENARYOSU.md)
- [Kütüphane ve lisanslar](docs/KUTUPHANE_VE_LISANSLAR.md)
- [Görüntü işleme ve eğitim](vision/README.md)
- [V2.1 model kartı](vision/artifacts/MODEL_CARD.md)

## Prototipten pilota

Pilot kullanım öncesinde gerçek toplama noktası verileri, kaynaklandırılmış çevresel katsayılar, sunucu tabanlı hesap/yetki yönetimi, HTTPS ve istek sınırlaması, kullanıcı bilgilendirmesi ve veri saklama/silme akışları tamamlanmalıdır. Mevcut kurum ekranları ve teslim doğrulaması demo işleyişini gösterir.

## Lisans

Kaynak kodu [Apache License 2.0](LICENSE) kapsamında sunulur. Kullanılan veri setleri, model bileşenleri ve üçüncü taraf kütüphaneler kendi lisans koşullarına tabidir.
