# Devridaim YOLOX-Nano V2.1 Model Kartı

- Eğitim: V2 en iyi Nano checkpoint'i üzerinde 416x416, düşük öğrenme oranlı 10 epoch ince ayar
- Sınıflar: plastic_bottle, aluminum_can, glass, paper, organic, battery
- Girdi: 416x416, letterbox, BGR float32 (0-255)
- Sınıf eşikleri: {"plastic_bottle": 0.7, "aluminum_can": 0.6, "glass": 0.575, "paper": 0.9, "organic": 0.65, "battery": 0.75}
- En az sınıf güven farkı: 0.08
- Test mAP50-95: 0.4181
- Test mAP50: 0.5692
- Negatif test yanlış alarm oranı: 0.0000
- CPU p50/p95: 23.1/64.9 ms
