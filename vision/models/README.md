# Model dosyaları

`devridaim_yolox_nano.onnx`, 21 Ağustos 2026 tarihli V2.1 Colab ince ayarından
üretilmiştir (3.655.952 bayt; SHA-256:
`33D803E8E3B33295F45E7CA61DFEE9DCDD3D68B4B04C3F43D91FDCD086C78B79`).
V2.1 değerlendirmesi sentetik veri içermeyen bağımsız test bölümü ve 240 zor negatif
görüntü kullanır. Üretim son işlemesi tek baskın sınıf, en az 0,08 sınıf güven farkı
ve sınıf bazlı muhafazakâr eşikler uygular.
Model dosyaları boyutları ve yeniden üretilebilirlik nedeniyle Git'e eklenmez; her sürümle birlikte
`metrics.json`, `class_map.json`, veri kartı ve eğitim yapılandırması saklanmalıdır.

Servis varsayılan olarak `vision/models/devridaim_yolox_nano.onnx` yolunu yükler. Farklı bir yol için
`DEVRIDAIM_MODEL_PATH`, model etiketi için `DEVRIDAIM_MODEL_VERSION` ortam değişkenini kullanın.
