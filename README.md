# İşaretçi Atölyesi

C/C++ **işaretçilerini (pointer) bellek modeli üzerinden** öğreten, Türkçe, mobil öncelikli etkileşimli web uygulaması.
Kastamonu Üniversitesi Bilgisayar Mühendisliği "C/C++ İşaretçiler (Pointer)" proje raporunun (ADDIE analiz aşaması) ürünüdür.

- **Canlı:** https://pointer-ogretici.vercel.app
- **Hazırlayanlar:** Hüseyin Eren ÇEYKEL, Yunus DELİBAŞ — **Öğretim elemanı:** Doç. Dr. Ekmel ÇETİN
- **Öğretmen kılavuzu:** [`docs/ogretim-elemani-kilavuzu.md`](docs/ogretim-elemani-kilavuzu.md)
- **Ödev belgeleri:** [Tasarım belgesi](docs/tasarim-belgesi.md) · [Hedef–etkinlik–ölçme tablosu](docs/hedef-etkinlik-olcme.md) · [Pilot planı (SUS, onam, gözlem formu)](docs/pilot-plani.md)

## Ne yapar?

| Özellik | Açıklama |
|---|---|
| Adım adım görselleştirici | Kod satır satır çalışır; yığın, öbek, global, adresler, ham baytlar, pointer okları, uyarı ve hatalar canlı gösterilir. Şema ve debugger tarzı **Bellek tablosu** görünümü. |
| 6 modül, Merrill akışı | Problem → ısınma → gösterim → çözümlü örnek → alıştırma → kodlama → bütünleştirme. |
| ~60 tahmin alıştırması | Tahmin et → çalıştır → karşılaştır. Doğru cevaplar **yorumlayıcıdan otomatik** hesaplanır (elle yazılmış cevap anahtarı yok). |
| 3 kademeli geri bildirim | 1. yanlış: kavram yanılgısı açıklaması + değerleri gizlenmiş vurgulu bellek, 2.: ipucu, 3.: çözümlü açıklama + yeniden oynatma. |
| 17 kodlama görevi | Öğrenci fonksiyon yazar; görünür örnek + **gizli sınamalarla** denetlenir; sızıntı/dangling/NULL hataları satır numarasıyla bildirilir. |
| Atölye | Serbest kod, izleme ifadeleri, bağlantıyla paylaşım (kod URL parçasında taşınır, sunucuya gitmez). |
| Kavram yanılgıları sayfası | Raporun 7 yanılgısı: doğrusu + karşı örnek (çalıştırılabilir). |
| Tekrar modu | Yanlış yapılan konulardan soru seçer; yanılgıya göre çalışma; iki kez doğru → listeden çıkar. |
| Ön / son test | Paralel iki form + kaygı/öz yeterlik/hata ayıklama ölçeği (rapor hedef 6). |
| Sunum modu | Derste projeksiyon: büyük yazı, klavye ile adımlama (→ / Boşluk / ←, PageUp/PageDown). |
| PWA + çevrimdışı | Ana ekrana eklenir, çevrimdışı çalışır. |
| Hesap (isteğe bağlı) | E-posta + şifre; ilerleme cihazlar arası senkronlanır. Veritabanı yoksa uygulama **misafir modunda** çalışır. |

## Hızlı başlangıç

Gereksinim: Node.js 20.9+ (24 önerilir).

```bash
npm ci
npm run dev          # http://localhost:3000
npm test             # birim + içerik doğrulama testleri
npm run lint
npm run build && npm start
```

Veritabanı ve hesap olmadan her şey çalışır (ilerleme tarayıcıda saklanır).

## Ortam değişkenleri

`.env.example` dosyasına bakın.

| Değişken | Ne için | Zorunlu mu |
|---|---|---|
| `DATABASE_URL` | Postgres bağlantısı (ör. Neon). Yoksa giriş arayüzü gizlenir. | Hayır |
| `BETTER_AUTH_SECRET` | Oturum imzalama anahtarı (`openssl rand -base64 32`). | Veritabanı varsa evet |
| `BETTER_AUTH_URL` | Canlı adres (ör. `https://pointer-ogretici.vercel.app`). | Önerilir |
| `NEXT_PUBLIC_SITE_URL` | Sitemap/OG için kök adres. | Hayır |

### Veritabanı kurulumu

```bash
vercel integration add neon                 # veya kendi Postgres'iniz
vercel env pull .env.local
npm run db:migrate                          # Better Auth tabloları + progress tablosu
```

`BETTER_AUTH_SECRET` ve `BETTER_AUTH_URL` değerlerini Vercel proje ortamına ekleyip yeniden yayınlayın.

## Yayın (Vercel)

```bash
vercel deploy --prod
```

## Proje yapısı

```
src/
  lib/c/            C alt kümesi yorumlayıcısı: lexer, parser, machine (bellek modeli + adım görüntüleri)
  lib/exercise.ts   alıştırma çözücü (doğru şıkkı yorumlayıcıdan üretir), kodlama/bütünleştirme denetimi
  lib/progress*.ts  yerel + sunucu ilerleme eşitlemesi; lib/stats.ts istatistik ve tekrar kuyruğu
  content/          modul1..6.ts, kodlama.ts, ornekler.ts, misconceptions.ts, types.ts, index.ts
  components/       Visualizer, MemoryView (şema), MemoryTable (adres tablosu), ModuleRunner, ...
  app/              sayfalar ve /api/auth, /api/progress
db/schema.sql       uygulamanın kendi tablosu
scripts/            migrate, ekran görüntüsü / uçtan uca (puppeteer-core), og görseli
```

## İçerik ekleme

Tüm içerik veridir; arayüze dokunmadan eklenir. Şema: `src/content/types.ts`.

**Yeni alıştırma** (`src/content/modulN.ts` içindeki `steps` dizisine):

```ts
{
  id: "ex-yeni",
  kind: "exercise",
  phase: "application",
  ex: {
    id: "m3-e11",                     // genelde benzersiz olmalı
    type: "output",                   // trace | output | bug | fill
    prompt: "Çıktı nedir?",
    code: `${H}int main() { int a[2]={1,2}; printf("%d\n", *(a+1)); return 0; }`,
    choices: [
      { text: "2" },                                   // doğru: yorumlayıcı belirler
      { text: "1", why: "İndeks 0'dan başlar." },    // yanlışların açıklaması zorunlu
      { text: "3", mis: "m-plus1" },                  // varsa kavram yanılgısı etiketi
    ],
    hint: "...", explain: "...", highlight: ["a"],
  },
}
```

`npm test` her alıştırmanın **tam bir doğru şıkkı** olduğunu, yanlışların açıklaması bulunduğunu, kodun çalıştığını,
alıştırma kodunun gösterimle aynı olmadığını (cevap sızmaması için), her yanılgının ≥3 alıştırmada ölçüldüğünü ve
kodlama görevlerinin çözümlerinin gizli sınamaları geçtiğini denetler. Şık sayısı 4'ten azsa otomatik tamamlanır.

**Yeni kodlama görevi:** `src/content/kodlama.ts` — `starter`, `tests` (ilki görünür, kalanı gizli), `must`/`forbid` kuralları,
`solution`. Testler çözümün geçtiğini ve `src/content/kodlama.test.ts` içindeki hatalı çözümlerin yakalandığını doğrular;
yeni göreve en az bir "hatalı çözüm" örneği ekleyin.

## Yorumlayıcının kapsamı ve sınırları

Desteklenen: `int/char/short/long/double/float/bool/size_t`, pointer, `int**`, diziler (çok boyutlu, iç içe başlatıcı),
`struct` (dolgu dahil), `typedef struct`, fonksiyonlar ve özyineleme, `malloc/calloc/free`, `new/delete`, C++ referans parametresi,
`printf`/`puts`/`putchar`, `cout`, `strlen/strcpy/strcmp/memset/memcpy`, `#define NAME değer`, `const`.

Desteklenmeyen (açık hata mesajıyla bildirilir): `scanf`/girdi, `switch`, `goto`, `static` yerel değişken, fonksiyon pointer'ları,
dosya işlemleri, `union`, dinamik boyutlu (VLA) diziler.

> **Önemli:** Bu ortam tanımsız davranışı (başlatılmamış pointer, dizi sınırı aşımı, free sonrası erişim) **hemen gösterir**;
> gerçek derleyiciler çoğu zaman sessizce devam eder. Arayüzde her hata için "Gerçek derleyicide ne olurdu?" notu vardır.
> Adresler örnektir (yığın 0x61fe.. biçiminde, öbek 0x1c2... biçiminde); `long` boyutu ve `%p` biçimi derleyiciye göre değişir.
> Sonsuz döngüler işlem sayacıyla kesilir; adım görüntüsü sınırı (1500) aşılırsa program çalışmaya devam eder, yalnızca ilk adımlar gösterilir.

## Testler

```bash
npm test                         # vitest
node scripts/e2e-code.mjs        # gerçek Chrome ile kodlama görevi (CHROME_PATH, BASE ortam değişkenleri)
node scripts/shot-one.mjs "/modul/dinamik-bellek?s=demo-1" ad 390 5   # ekran görüntüsü
```

## Gizlilik

Yazılan kodlar tarayıcıda çalışır, sunucuya gönderilmez. Giriş yapılırsa yalnızca ad, e-posta ve ilerleme kayıtları
(adım/alıştırma durumu, deneme sayısı, yanılgı sayaçları, ön/son test puanları) saklanır. Girişsiz kullanımda her şey yalnızca cihazdadır.

## Lisans / atıf

Rapor kaynakçası ve kuramsal çerçeve proje raporundadır.
