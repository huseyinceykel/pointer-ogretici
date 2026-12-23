# Hedef – Etkinlik – Ölçme Eşleştirmesi

Bu belge uygulamanın gerçek içeriğinden (`src/content`) üretilmiştir (22 Aralık 2026 sürümü). İki düzeyde eşleştirme içerir:

1. **Modül düzeyi:** Her modül raporun bir öğretim hedefine karşılık gelir (Modül 1 → Hedef 1 … Modül 5 → Hedef 5). Modül 6 raporun isteğe bağlı "köprü konular" bölümüdür.
2. **Alt hedef (öğrenme çıktısı) düzeyi:** Raporun a, b, c… alt hedeflerinin her biri, onu ölçen **alıştırma, kodlama görevi ve bütünleştirme** adımlarıyla eşlenmiştir. Eşleme `src/content/objectives.ts` dosyasındadır ve **otomatik testle denetlenir**: her çıktı en az bir alıştırma *ve* bir uygulama (kodlama/bütünleştirme) ile ölçülür, her alıştırma en az bir çıktıya bağlıdır. (Bu denetim, "swap'ı pointer ile yazabilme" çıktısının yalnızca kodlama görevleriyle ölçüldüğünü ortaya çıkardı; **`ex-swap-ptr`** alıştırması eklendi.)

Eşlemeyi tasarım ekibi yaptı (içerik uzmanı yargısı); bağımsız bir uzman uyum değerlendirmesi yapılmadı.

## Modül düzeyi

| # | Öğretim hedefi (rapor) | Modül | Öğretim etkinlikleri | Uygulama / ölçme | Hedeflenen kavram yanılgıları |
|---|---|---|---|---|---|
| 1 | Öğrenciler bellek modelini açıklayabilecek | Bellek modeli | 1 problem, 1 kavram, 2 gösterim, 1 çözümlü örnek | 8 tahmin alıştırması (izleme 2, çıktı 5, hata bulma 0, eksik tamamlama 1), 2 kodlama görevi, 1 bütünleştirme | – |
| 2 | Öğrenciler pointer tanımlayıp kullanabilecek | Pointer temelleri | 1 problem, 1 kavram, 4 gösterim, 1 çözümlü örnek | 14 tahmin alıştırması (izleme 4, çıktı 5, hata bulma 3, eksik tamamlama 2), 3 kodlama görevi, 1 bütünleştirme | `int *p;` satırındaki `*` ile `*p = 5;` satırındaki `*` aynı işi yapar.; Pointer tanımlanınca otomatik olarak bir değişkeni gösterir.; `p = q` ataması, gösterilen değerleri kopyalar. |
| 3 | Öğrenciler pointer ile diziler arasındaki ilişkiyi kullanabilecek | Pointer ve diziler | 1 problem, 1 kavram, 1 gösterim, 1 çözümlü örnek | 10 tahmin alıştırması (izleme 3, çıktı 5, hata bulma 1, eksik tamamlama 1), 3 kodlama görevi, 1 bütünleştirme | `p+1` adresi 1 bayt artırır.; Dizi ve pointer tamamen aynı şeydir. |
| 4 | Öğrenciler pointer'ları fonksiyonlarla kullanabilecek | Pointer ve fonksiyonlar | 1 problem, 1 kavram, 2 gösterim, 1 çözümlü örnek | 10 tahmin alıştırması (izleme 1, çıktı 6, hata bulma 1, eksik tamamlama 2), 3 kodlama görevi, 1 bütünleştirme | Fonksiyonda parametreyi değiştirmek, çağıran taraftaki değişkeni değiştirir. |
| 5 | Öğrenciler dinamik bellek yönetimini temel düzeyde uygulayabilecek | Dinamik bellek | 1 problem, 1 kavram, 3 gösterim, 1 çözümlü örnek | 10 tahmin alıştırması (izleme 1, çıktı 3, hata bulma 5, eksik tamamlama 1), 3 kodlama görevi, 1 bütünleştirme | `free(p)` sonrasında `p` NULL olur. |
| 6 | Veri Yapıları dersine hazırlık (isteğe bağlı) | Köprü konular | 1 problem, 1 kavram, 3 gösterim, 1 çözümlü örnek | 8 tahmin alıştırması (izleme 1, çıktı 4, hata bulma 2, eksik tamamlama 1), 3 kodlama görevi, 1 bütünleştirme | – |

**Toplam:** 6 modül, 15 gösterim, 60 tahmin alıştırması, 17 kodlama görevi, 6 bütünleştirme görevi.

**Hedef 6 (tutum ve öz yeterlik):** Ön/son test sayfasındaki (`/olcek`) kaygı, öz yeterlik ve hata ayıklama alışkanlığı ifadeleri ile ölçülür; iki paralel bilgi formu (A/B) aynı sayfadadır.

## Alt hedef düzeyi

### Modül 1: Bellek modeli

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 1.1 | Değişkenin bellekte bir adı, adresi, türü ve değeri olduğunu açıklayabilecek | `ex-copy` (izleme), `ex-addr` (çıktı), `ex-char` (izleme), `ex-narrow` (çıktı) | bütünleştirme |
| 1.2 | & (adres alma) operatörünün sonucunu tahmin edebilecek | `ex-addr` (çıktı), `ex-adjacent` (çıktı), `ex-fill` (eksik tamamlama) | `kod-ayni-yer`, bütünleştirme |
| 1.3 | Farklı veri türlerinin bellekte kapladığı alanı (sizeof) ilişkilendirebilecek | `ex-sizeof` (çıktı), `ex-narrow` (çıktı), `ex-adjacent` (çıktı), `ex-cast` (çıktı) | `kod-bayt`, bütünleştirme |

### Modül 2: Pointer temelleri

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 2.1 | Pointer değişkenini doğru türle tanımlayıp başlatabilecek | `ex-which-addr` (eksik tamamlama), `ex-size` (çıktı), `ex-auto-out` (çıktı) | `kod-buyuk`, bütünleştirme |
| 2.2 | Tanımlamadaki * ile içeriğe erişimdeki (dereference) * arasındaki farkı ayırt edebilecek | `ex-compound` (çıktı), `ex-star-out` (çıktı), `ex-star-trace` (izleme) | `kod-ikiye-katla`, bütünleştirme |
| 2.3 | p, *p ve &p ifadelerinin değerini bir kod parçasında izleyerek bulabilecek | `ex-activate` (izleme), `ex-which-addr` (eksik tamamlama), `ex-star` (izleme), `ex-copy` (çıktı), `ex-copy2` (eksik tamamlama), `ex-chain` (izleme) | `kod-buyuk`, bütünleştirme |
| 2.4 | NULL ve başlatılmamış (wild) pointer risklerini tanıyabilecek | `ex-auto-bug` (hata bulma), `ex-wild` (hata bulma), `ex-null` (hata bulma) | `kod-guvenli`, bütünleştirme |

### Modül 3: Pointer ve diziler

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 3.1 | Dizi adının ilk elemanın adresi olduğunu açıklayabilecek | `ex-sizeof-arr` (çıktı), `ex-eq` (izleme), `ex-string` (çıktı) | bütünleştirme |
| 3.2 | Pointer aritmetiğinin (p+1) türe göre kaç bayt ilerlediğini hesaplayabilecek | `ex-plus1` (çıktı), `ex-plus1-double` (çıktı), `ex-diff` (izleme), `ex-walk` (çıktı), `ex-oob` (hata bulma) | `kod-topla`, `kod-uzunluk`, bütünleştirme |
| 3.3 | a[i] ile *(a+i) eşdeğerliğini kullanarak dizi üzerinde dolaşabilecek | `ex-activate` (izleme), `ex-walk` (çıktı), `ex-fill` (eksik tamamlama), `ex-oob` (hata bulma), `ex-string` (çıktı) | `kod-topla`, `kod-ters`, `kod-uzunluk`, bütünleştirme |

### Modül 4: Pointer ve fonksiyonlar

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 4.1 | Değerle ve adresle (referansla) parametre geçirme arasındaki farkı açıklayabilecek | `ex-activate` (çıktı), `ex-swap` (çıktı), `ex-fill-call` (eksik tamamlama), `ex-trace-ptr` (izleme), `ex-cpp-ref` (çıktı) | `kod-minmax`, `kod-bol`, `kod-takas-ref`, bütünleştirme |
| 4.2 | swap gibi bir fonksiyonu pointer kullanarak yazabilecek | `ex-swap-ptr` (eksik tamamlama) | `kod-bol`, `kod-takas-ref`, bütünleştirme |
| 4.3 | Diziyi fonksiyona pointer olarak geçirebilecek | `ex-array` (çıktı), `ex-sizeof-param` (çıktı), `ex-return-ptr` (çıktı), `ex-dangling-local` (hata bulma) | `kod-minmax`, bütünleştirme |

### Modül 5: Dinamik bellek

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 5.1 | malloc/free (C) veya new/delete (C++) ile bellek ayırıp serbest bırakabilecek | `ex-size` (çıktı), `ex-fill-size` (eksik tamamlama), `ex-calloc` (izleme), `ex-new` (hata bulma) | `kod-dizi-olustur`, `kod-kopyala`, `kod-genislet`, bütünleştirme |
| 5.2 | Bellek sızıntısı ve dangling pointer hatalarını bir kodda bulup düzeltebilecek | `ex-activate` (çıktı), `ex-leak` (hata bulma), `ex-uaf` (hata bulma), `ex-free-guard` (hata bulma), `ex-double` (hata bulma), `ex-null-after` (çıktı), `ex-new` (hata bulma) | `kod-genislet`, bütünleştirme |

### Modül 6: Köprü konular

| Çıktı | Öğrenme çıktısı | Alıştırmalar | Kodlama / bütünleştirme |
|---|---|---|---|
| 6.1 | Pointer'a pointer (int**) ifadelerini izleyebilecek | `ex-activate` (çıktı), `ex-eq` (izleme) | `kod-basa-ekle` |
| 6.2 | Yapı (struct) pointer'ını `->` ile kullanabilecek | `ex-struct-size` (çıktı), `ex-arrow` (çıktı) | bütünleştirme |
| 6.3 | Bağlı listenin düğümlerini bellek tablosunda çizebilecek | `ex-list` (çıktı), `ex-free-order` (hata bulma), `ex-leak-list` (hata bulma), `ex-fill-link` (eksik tamamlama) | `kod-basa-ekle`, `kod-say`, `kod-listeyi-sil`, bütünleştirme |

## Ölçme türleri

| Ölçme | Ne ölçer | Geri bildirim |
|---|---|---|
| Tahmin alıştırması (izleme / çıktı / hata bulma / eksik tamamlama) | Bellek modeli ve davranış tahmini (bilgi, kavrama) | 1. yanlış: yanılgıyı adlandıran açıklama + bellek vurgusu; 2.: ipucu; 3.: çözümlü açıklama |
| Kodlama görevi (gizli sınamalı) | Pointer'lı kod yazma (uygulama) | Hata türüne göre: NULL, wild, dangling, sızıntı, sınır aşımı, satır numarasıyla |
| Bütünleştirme | Küçük program yazma ve belleği yorumlama (sentez) | Beklenen çıktı ve zorunlu kalıp denetimi |
| Ön / son test | Öğrenme kazancı, kaygı, öz yeterlik | Sonuç özeti |
