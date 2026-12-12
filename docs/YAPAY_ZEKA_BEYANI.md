# Yapay zekâ kullanım beyanı taslağı

Bu belge şartnamenin 10.5 Yapay Zekâ Kullanımı Maddesi için teknik beyan taslağıdır. Gerçek final yapılandırmasına göre güncellenmelidir.

## Kullanım amacı

Devridaim yapay zekâyı iki sınırlı görevde kullanır:

1. Kullanıcının çektiği fotoğraftaki baskın tüketim sonrası atığı altı izinli sınıftan birine eşlemek
2. Atık ayrıştırma ve teslime hazırlık hakkında Türkçe doğal dilde kısa rehberlik vermek

Model çevresel katsayı üretmez, kullanıcı kimliği çıkarmaya çalışmaz ve teslim doğrulamasını tek başına kararlaştırmaz.

## Model ve servis

- Varsayılan model kimliği: `gpt-5.6-luna`
- Sağlayıcı: OpenAI API
- API yüzeyi: Responses API
- SDK: `openai` JavaScript/TypeScript paketi 7.4.0, Apache-2.0
- Model erişimi: Harici servis; model ağırlıkları proje içinde bulunmaz
- Model adı `.env` içindeki `OPENAI_MODEL` ile değiştirilebilir

Model değiştirilirse bu beyan, test sonuçları ve hata matrisi de değiştirilmelidir.

## Veri kaynağı ve akışı

- Görüntü kullanıcı tarafından kamera veya galeriden seçilir.
- Mobil uygulama görüntüyü yalnız yapılandırılmış Devridaim sunucusuna gönderir.
- API anahtarı sadece sunucudadır.
- Sunucu görüntüyü diske veya veri tabanına yazmaz.
- İstek kalıcı saklama kapalı gönderilir.
- Modelden yalnız `wasteKey`, `confidence` ve kısa gözlenebilir gerekçe istenir.
- Sonuç izinli sınıf listesi ve Zod şemasıyla doğrulanır.
- Çevresel göstergeler ayrı, sürümlenebilir katalogdan gelir.

## Çıktı doğrulama ve açıklanabilirlik

- Uygulama güven skorunu kullanıcıya gösterir.
- Kullanıcı sınıfı “Düzelt” arayüzüyle değiştirebilir.
- Model kısa görsel gerekçe üretir; bu gerekçe sonuç ekranında gösterilir.
- İzinli sınıf dışındaki çıktı reddedilir.
- API hatası veya geçersiz çıktı gizlenmez; yerel mod rozeti gösterilir.
- Pilot sırasında model tahmini ve kullanıcı düzeltmesi birlikte tutularak sınıf bazlı hata matrisi üretilecektir.

## Hata ve yanlılık riskleri

- Kirli, ezilmiş, kısmen görünür veya çok malzemeli nesneler yanlış sınıflanabilir.
- Arka plan, ışık ve kamera kalitesi güveni etkileyebilir.
- Ambalaj üzerindeki marka/görsel ipuçları modele yanlış korelasyon verebilir.
- “Organik” ve kompozit ambalaj gibi sınıflarda yerel toplama kuralı değişebilir.
- Fotoğrafta istemeden insan veya kişisel bilgi bulunabilir.
- Sohbet yanıtı yerel belediye kuralını güncel bilmiyor olabilir.

Azaltıcı kontroller: tek nesne çekim yönergesi, güven skoru, insan düzeltmesi, yerel kural uyarısı, tehlikeli atık güvenlik mesajı, çıktı şeması, veri minimizasyonu ve saha doğrulamasıdır.

## Bakanlık verisi sınırı

Bakanlık tarafından sağlanacak hiçbir veri, açık yazılı izin ve uygun veri işleme değerlendirmesi olmadan bu harici AI servisine gönderilmemelidir. Teknik olarak üretim ortamında kaynak etiketi `bakanlik` olan kayıtlar için dış AI çağrısını engelleyen politika uygulanmalıdır.

## Demo ve üretim ayrımı

API anahtarı veya sunucu yoksa mobil uygulama açıkça “Sunum modu” der ve yerel örnek akışı çalıştırır. Bu mod gerçek yapay zekâ başarımı olarak raporlanmamalıdır. Ön değerlendirme raporunda hangi ekran görüntüsü/testin gerçek API, hangisinin demo modu olduğu belirtilmelidir.
