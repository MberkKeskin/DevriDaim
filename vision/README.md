# Devridaim görüntü işleme

Devridaim'in görüntü zinciri altı uygulama sınıfını aynı sırada kullanır:

1. `plastic_bottle` — PET plastik şişe
2. `aluminum_can` — alüminyum içecek kutusu
3. `glass` — cam şişe veya kavanoz
4. `paper` — temiz kâğıt veya karton
5. `organic` — organik mutfak atığı
6. `battery` — taşınabilir atık pil

## Neden YOLOX-Nano?

YOLOX-Nano 416 piksel girdide yaklaşık 0,91 milyon parametre ve 1,08 GFLOP kullanır.
Apache-2.0 lisanslıdır ve ONNX Runtime, OpenVINO, ncnn ve TensorRT gibi çalışma
ortamlarına aktarılabilir. Uygulamadaki sunucu destekli canlı tarama ve düşük donanımlı
CPU endpoint'i için boyut/başarım dengesi bu nedenle uygundur. Üretime alınacak model
adı değil, Colab çıktısındaki ayrılmış test metrikleri ve CPU p50/p95 gecikmesiyle kabul edilir.

## Veri politikası

V2 eğitim koşusu Drinking Waste, Trash Detection Dataset, TACO ve RecyBat24
kaynaklarındaki gerçek görüntüleri birleştirir. Sentetik veri kullanılmaz. Desteklenen
altı sınıftan hiçbirini içermeyen 1.680 zor negatif görüntü de eğitim, doğrulama ve test
bölümlerine ayrılmıştır; bunların içinde genel COCO sahneleri ile Devridaim arayüz ve
rapor görselleri bulunur.

Geniş `plastic` ve `metal` etiketleri PET şişe veya alüminyum içecek kutusu olarak
yeniden etiketlenmez. Kaynak kimliğiyle deterministik bölme yapılır; SHA-256 ve algısal
pHash tekrarları bölme öncesinde elenir. Görüntünün %80'inden fazlasını kaplayan şüpheli
tam-kare kutular dışlanır. Renk, ölçek, öteleme, sınırlı dönüş, yatay çevirme ve düşük
oranlı mosaic yalnız eğitim yükleyicisinde uygulanır. Doğrulama ve test görüntüleri
artırılmaz.

## Colab eğitimi

Yeniden üretilebilir [Devridaim_YOLOX_Nano_V2_Colab.ipynb](notebooks/Devridaim_YOLOX_Nano_V2_Colab.ipynb)
notebook'u veri indirmeden ONNX paketine kadar kendi kendine yeterlidir. Çıktılar
Colab çalışma alanındaki `Devridaim/model-runs/<tarih-saat>/` altında tutulur ve tek
ZIP paketine alınır:

- `devridaim_yolox_nano.onnx`
- `metrics.json`
- `MODEL_CARD.md`
- `data_card.json` ve `manifest.jsonl`
- `class_map.json`, eğitim yapılandırması ve en iyi checkpoint

Üretim güven eşiği her sınıf için doğrulama F1'ı, en az %85 doğrulama kesinliği,
zor-negatif yanlış alarm cezası ve muhafazakâr güven tabanlarıyla seçilir. Test kümesi
eğitim için kullanılmaz.

## Eğitilmiş model sonucu

21 Ağustos 2026 tarihli `20260821-nano416-v21` sürümü, V2 Nano checkpoint'i üzerinde
416×416 girdi ve düşük öğrenme oranıyla ince ayarlandı. Ayrılmış test kümesinde
mAP@0.50:0.95 **0,4181**, mAP@0.50 **0,5692** ölçüldü. Muhafazakâr üretim eşiklerinde
kabul edilen sınıfların IoU@0.50 kesinliği %92,5–%100 aralığındadır. 240 atıksız test
görselinin hiçbirinde yanlış alarm oluşmadı. ONNX Runtime CPU ölçümünde p50 **23,1 ms**,
p95 **64,9 ms**; model dosyası **3,66 MB**'tır. Ayrıntılı sonuçlar
`vision/artifacts/metrics.json` dosyasındadır.

Bu politika özellikle yanlış sınıf göstermeyi azaltmak için tasarlanmıştır. Kâğıt,
organik ve pil gibi görsel çeşitliliği yüksek sınıflarda model emin olmadığı nesneyi
etiketlemeyebilir; uygulama bu durumda kullanıcıdan daha yakın, tek nesneli ve aydınlık
bir kare ister. Üretim ekranı düşük güvenli tahmini doğru sonuç gibi göstermemelidir.

Servis her aday kutu için yalnız en güçlü sınıfı tutar, ikinci sınıfa karşı en az 0,08
güven farkı arar ve bütün sınıflara tek bir NMS geçişi uygular. Bu sayede aynı fiziksel
nesnenin üst üste binen farklı etiketlerle gösterilmesi engellenir. Canlı kamera ekranı
ayrıca etiketi ancak aynı nesne iki ardışık karede doğrulandığında görünür yapar.

## Endpoint'i çalıştırma

Colab çıktısındaki ONNX dosyasını `vision/models/` klasörüne kopyalayın:

```powershell
docker build -f vision/service/Dockerfile -t devridaim-detector vision
docker run --rm -p 8000:8000 -e DEVRIDAIM_MODEL_VERSION=20260821-nano416-v21 devridaim-detector
```

Model servisi `POST /v1/detect` üzerinden base64 JPEG/PNG/WebP alır. Express sunucusu
bu servisi dış dünyaya doğrudan açmaz; `DETECTION_API_URL=http://127.0.0.1:8000`
değeriyle `POST /api/waste/detect` proxy endpoint'ini sunar. Mobil uygulama yalnız
Express adresini `EXPO_PUBLIC_API_URL` olarak bilir.

Örnek algılama yanıtı:

```json
{
  "detections": [
    {
      "wasteKey": "plastic_bottle",
      "confidence": 0.91,
      "box": { "x": 0.18, "y": 0.12, "width": 0.41, "height": 0.72 }
    }
  ],
  "imageWidth": 1080,
  "imageHeight": 1440,
  "latencyMs": 64,
  "model": {
    "name": "YOLOX-Nano",
    "version": "20260821-nano416-v21",
    "backend": "onnxruntime",
    "inputSize": 416
  }
}
```

Servis görüntüyü yalnız bellekte işler; dosyaya veya veritabanına yazmaz. 8 MB ve 20
megapiksel sınırları, MIME doğrulaması, kutu sınırı ve istek zaman aşımı uygulanır.

Servis çalışırken `vision/.venv/Scripts/python.exe vision/tests/regression_endpoint.py`
komutu beş bilinen zor-negatif arayüz görselinin sonuç üretmediğini ve gerçek PET şişe
örneğinin doğru sınıfa gittiğini denetler.
