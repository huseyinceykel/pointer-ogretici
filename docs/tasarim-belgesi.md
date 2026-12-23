# Tasarım Belgesi — İşaretçi Atölyesi

ADDIE'nin **Analiz** aşaması `Pointer_Analiz_Raporu.pdf` ile tamamlanmıştır. Bu belge **Tasarım** ve **Geliştirme** kararlarını, bunların analiz bulgularına nasıl dayandığını ve **Uygulama/Değerlendirme** planını özetler.
Hazırlayanlar: Hüseyin Eren ÇEYKEL, Yunus DELİBAŞ · Öğretim elemanı: Doç. Dr. Ekmel ÇETİN · Kastamonu Üniversitesi, Bilgisayar Mühendisliği.

## 1. Analizden tasarıma: ihtiyaç → karar

| Analiz bulgusu (rapor) | Tasarım kararı | Uygulamadaki karşılığı |
|---|---|---|
| Öğrenci sözdizimini ezberliyor, bellekte ne olduğunu canlandıramıyor | Bellek görünümü (kavramsal makine) kodla eş zamanlı | Kod ve bellek yan yana; yığın/öbek, adres, bayt, ok |
| Statik tahta çizimleri yetersiz (Sorva 2013; du Boulay 1986) | Kod satır satır çalışır, adım ileri/geri | Yorumlayıcı tarayıcıda çalışır, her adım bir anlık görüntü |
| Pasif izleme öğretmez (Hundhausen vd. 2002) | Tahmin → çalıştır → karşılaştır | Her alıştırmada önce tahmin, sonra bellekte doğrulama |
| Yanlış cevaba "yanlış" demek yetmez (Aung vd. 2021) | 3 kademeli geri bildirim | 1. yanlış: yanılgı açıklaması + vurgu; 2.: ipucu; 3.: çözümlü açıklama |
| Kavram yanılgıları yaygın (Kaczmarczyk vd. 2010) | Yanılgıya bağlı seçenekler | Her yanlış şık bir yanılgı etiketine bağlı; 7 yanılgı sayfası |
| Seviye farkı, farklı hız | Kullanıcı kontrollü ilerleme | Kilit yok; ön koşul sırası öneri olarak verilir |
| Sınıf kalabalık, birebir ilgi sınırlı | Bireysel çalışma + sunum modu | Sunum modu (büyük yazı, klavye) ve ders dışı erişim |
| Kaygı ve "en zor konu" algısı (hedef 6) | Küçük adımlar, anında geri bildirim, ön/son test ölçeği | `/olcek`: bilgi soruları + kaygı/öz yeterlik ifadeleri |
| Python Tutor Türkçe/müfredatlı/geri bildirimli değil | Pointer'a özel, Türkçe, rehberli | Tüm içerik Türkçe, 6 modül raporun içerik analiziyle birebir |

## 2. Öğretim stratejisi: Merrill'in beş ilkesi → modül akışı

Her modül aynı kalıbı izler (öğrenci modeli oturtur, yük tahmin edilebilir kalır):

```mermaid
flowchart LR
  A[Problem<br/>gerçek bir soru] --> B[Harekete geçirme<br/>kısa tahmin]
  B --> C[Gösterim<br/>kod + bellek eş zamanlı]
  C --> D[Çözümlü örnek<br/>karşı örnek dahil]
  D --> E[Uygulama<br/>tahmin alıştırmaları]
  E --> F[Kodlama görevi<br/>gizli sınamalı]
  F --> G[Bütünleştirme<br/>mini program + bellek yorumu]
  E -. yanlış .-> H{Geri bildirim}
  H -->|1. yanlış| H1[Yanılgı adı + vurgu]
  H -->|2. yanlış| H2[İpucu]
  H -->|3. yanlış| H3[Çözümlü açıklama + yeniden oynatma]
  H1 --> E
  H2 --> E
  H3 --> E
```

| Merrill ilkesi | Uygulama |
|---|---|
| Problem merkezlilik | Modül "swap neden çalışmıyor?" gibi somut bir problemle açılır |
| Harekete geçirme | Önceki bilgiyi (değişken, dizi) tahmin sorusuyla çağırır |
| Gösterim | Kod + bellek eş zamanlı; örnek ve karşı örnek |
| Uygulama | 60 tahmin alıştırması (izleme, çıktı, hata bulma, eksik tamamlama) ve 17 kodlama görevi; destek azaltılarak |
| Bütünleştirme | Her modül sonunda mini program ve bellek tablosunu yorumlama |

## 3. Çoklu ortam ve bilişsel yük (Mayer, Sweller)

| İlke | Uygulama |
|---|---|
| Bitişiklik | Kod ve bellek görünümü yan yana (mobilde sekmeli), ayrı sayfaya gönderilmez |
| İşaretleme (signaling) | Çalışan satır vurgulanır; yanlış cevapta ilgili bellek hücresi vurgulanır |
| Parçalama (segmenting) | Konu küçük adımlara bölünür; öğrenci ilerlemeyi kontrol eder |
| Tutarlılık | Az renkli, tek vurgu rengi, gereksiz süs yok |
| Ön eğitim | Problem ve ısınma, gösterimden önce gelir |
| Çözümlü örnek etkisi | Uygulamadan önce çözümlü örnek; üçüncü yanlışta çözüm oynatılır |

## 4. Bilgi mimarisi ve ekranlar

```mermaid
flowchart TD
  Home[Ana sayfa<br/>modül kartları + ilerleme] --> M[Modül 1–6]
  Home --> Olcek[Ön / son test]
  Home --> Atolye[Atölye<br/>serbest kod]
  Home --> Tekrar[Tekrar<br/>yanlış yapılanlardan]
  Home --> Yanilgi[Yanılgılar]
  Home --> Giris[Giriş / kayıt<br/>isteğe bağlı]
  M --> Adim[Adım: problem → ... → bütünleştirme]
```

| Ekran | Amaç | Görüntü |
|---|---|---|
| Ana sayfa | Yol haritası, ilerleme, ön test çağrısı | ![](img/ana-m.png) |
| Modül (gösterim) | Kod + bellek eş zamanlı izleme | ![](img/demo-d.png) |
| Kodlama görevi (hatalı çözüm) | Satır numaralı, yanılgıya özel geri bildirim | ![](img/kod-fail-m.png) |
| Bellek tablosu | Adres, bayt, tür, değer | ![](img/tablo-d.png) |
| Atölye | Kendi kodunu yaz ve izle | ![](img/atolye-masaustu.png) |
| Ön/son test | Öğrenme kazancı ve tutum ölçümü | ![](img/olcek-m.png) |

*Görüntüler canlı siteden 22 Aralık 2026'da alınmıştır.*

## 5. Hata geri bildirimi (uygulamanın çekirdeği)

Yorumlayıcı, kodu gerçekten çalıştırır ve hatayı **hangi satırda, neden** olduğuyla Türkçe bildirir:

| Durum | Bildirim |
|---|---|
| Başlatılmamış (wild) pointer | "Geçersiz adres … başlatılmamış pointer kullanıldı" |
| NULL erişimi | "NULL pointer'ın gösterdiği yere erişildi… segmentation fault olurdu" |
| `free` sonrası erişim | "Serbest bırakılmış belleğe erişildi: dangling pointer" |
| Yerel değişken adresi döndürme | "Fonksiyon bittiği için geçersiz olan yerel değişkene erişildi" |
| Double free, yığın adresini `free` | Ayrı mesajlarla |
| Dizi/blok sınırı aşımı | "Ayrılan 12 baytın dışına erişildi (tanımsız davranış)" |
| Bellek sızıntısı | "N blok (M bayt) serbest bırakılmadı" |
| Uyumsuz pointer türü | Derleyici uyarısı (ör. `int *` → `char *`) |
| Sonsuz döngü, sözdizimi hatası | Adım sınırı mesajı; "`;` unutulmuş olabilir" gibi ipuçları |

Kodlama görevlerinde öğrenci fonksiyonu yazar; görünen bir örnek ve **gizli sınamalarla** denetlenir, böylece sabit çıktı yazdırarak geçmek mümkün değildir (17 görev için 23 hatalı çözüm örneği otomatik testlerle reddedilir).

## 6. Teknik tasarım

- **Mimari:** Next.js (App Router) + TypeScript; yorumlayıcı **tarayıcıda** çalışır (sunucuda kod çalıştırma yok: güvenlik ve gecikme riski yok).
- **C alt kümesi yorumlayıcısı:** `int/char/double`, pointer, dizi, struct, fonksiyon, `malloc/free`, `new/delete`, `printf/cout`; gerçekçi adresler ve bayt düzeyi bellek.
- **Hesap (isteğe bağlı):** Better Auth + Neon Postgres; ilerleme cihazlar arası eşitlenir. Hesapsız kullanımda ilerleme tarayıcıda tutulur.
- **PWA:** Çevrimdışı çalışma Edge (Chromium) ile doğrulandı: service worker kaydolur, 12 sayfa önbelleğe alınır, internet kesilince sayfalar açılır.
- **Kalite:** 211 otomatik test (yorumlayıcı, içerik, kodlama görevleri, hatalı çözümler, öğrenme çıktısı eşlemesi). Uçtan uca testler gerçek tarayıcıda: ana akış, kodlama görevi, hesap açma/giriş/cihazlar arası ilerleme. Lighthouse (canlı site, Edge): erişilebilirlik 100, en iyi uygulamalar 100, SEO 100, performans 97–100.
- **Mobil uyumluluk (ölçüldü):** 360×640 ve 390×844 ekranda 13 sayfanın hiçbirinde yatay taşma yok. Alt gezinme çubuğu, dokunma hedefleri ≥ 44 px (adım noktaları hariç: bunlar görsel ilerleme göstergesidir, kesin gezinme için adım listesi kullanılır) ve en küçük yazı 12 px olacak şekilde düzenlendi. Kod ve bellek görünümü mobilde sekmeli, masaüstünde yan yana. Gerçek bir telefonda (dokunmatik klavye, iOS Safari) denenmedi; ölçümler Chromium (Edge) mobil emülasyonuyla yapıldı.
- **Derleyici doğrulaması:** Uygulamadaki 133 programın 116'sı (hatasız çalışanların tamamı) GCC 15.2 ile aynı çıktıyı verdi, fark 0 (bkz. `gcc-dogrulama.md`).

## 7. Sınırlılıklar (dürüst not)

1. **Gerçek öğrenciyle sınanmadı.** Öğrenme etkisi hakkında kanıt yoktur; `pilot-plani.md` bunun için hazırlanmıştır.
2. Adresler **simüle edilir** (değerler gerçek programdakilerden farklıdır); program **çıktıları** ise GCC ile doğrulandı. Tanımsız davranış durumları kasıtlı olarak hata olarak gösterilir. Öğrencinin Atölye'de yazdığı rastgele kod için aynı garanti verilemez (C alt kümesi).
3. Hedef–etkinlik eşleştirmesi alt hedef düzeyinde yapıldı ve testle denetlenir (bkz. `hedef-etkinlik-olcme.md`); eşlemeyi bağımsız bir uzman değerlendirmedi.
4. Analiz örneklemi küçüktür (12 öğrenci, 5'i "ilk pointer'da zorlandım" dedi); genelleme yapılmaz.
5. C++ desteği temel düzeydedir (`new/delete`, referans karşılaştırması); şablonlar, sınıflar, akıllı pointer'lar kapsam dışıdır.

## 8. Uygulama ve değerlendirme

Derste projeksiyonla, laboratuvarda bireysel ve ders dışında kullanım için bkz. `ogretim-elemani-kilavuzu.md`. Değerlendirme: ön/son test, kullanılabilirlik (SUS) ve gözlem için bkz. `pilot-plani.md`.
