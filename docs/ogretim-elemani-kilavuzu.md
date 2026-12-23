# Öğretim Elemanı Kılavuzu — İşaretçi Atölyesi

Bu kılavuz, uygulamayı **derste (projeksiyonla)**, **laboratuvarda** ve **ders dışında** kullanmanız için hazırlanmıştır.
Uygulama adresi: https://pointer-ogretici.vercel.app (kurulum gerekmez; tarayıcı yeterlidir, telefonda da çalışır).

## 1. Uygulama bir bakışta

- **6 modül** (Modül 6 isteğe bağlı), toplam **116 adım**: problem, kavram, gösterim, **çözümlü örnek**, **60 tahmin alıştırması**, **17 kodlama görevi**, 6 bütünleştirme görevi.
- Her adımda öğrenci **önce tahmin eder, sonra kodu satır satır çalıştırıp belleği izler**.
- Yanlış yanıtta kavram yanılgısı açıklanır; 2. yanlışta ipucu, 3.'de çözüm gösterilir.
- Kendi hızında ilerler; kilit yoktur (modüller ön koşul sırasıyla önerilir).

### Modüller, hedefler ve süre önerisi

| # | Modül | Rapordaki hedef | Adım | Yaklaşık süre |
|---|---|---|---|---|
| 1 | Bellek modeli | 1: ad/adres/tür/değer, `&`, `sizeof` | 16 | 25 dk |
| 2 | Pointer temelleri | 2: tanımlama, `*`, `p/*p/&p`, NULL, wild | 25 | 45 dk |
| 3 | Pointer ve diziler | 3: dizi adı, `p+1`, `a[i] ≡ *(a+i)` | 18 | 35 dk |
| 4 | Pointer ve fonksiyonlar | 4: değerle/adresle geçirme, `swap`, dizi geçirme | 19 | 35 dk |
| 5 | Dinamik bellek | 5: `malloc/free`, `new/delete`, sızıntı, dangling | 20 | 40 dk |
| 6 | Köprü konular (isteğe bağlı) | Veri Yapıları hazırlığı: `int**`, `->`, bağlı liste | 18 | 35 dk |

Hedef 6 (tutum, kaygı, öz yeterlik, bellek çizme / debugger alışkanlığı) için **Ön/Son test** sayfası (`/olcek`) ve
"bellek tablosunu kendin çiz" bütünleştirme adımları vardır.

## 2. Kullanım senaryoları

### A) Derste projeksiyonla

1. Modül sayfasında **"Sunum modu"** düğmesine basın: yazı büyür, menüler gizlenir.
2. **→ / Boşluk** ile kodu bir adım ilerletin, **←** ile geri alın. **PageDown/PageUp** adımlar (gösterim, alıştırma) arasında gezer. **Esc** çıkar.
3. Her adımdan önce sınıfa sorun: **"Bir sonraki satırdan sonra `*p` kaç olur?"** Oyu alın, sonra ilerletin.
4. Bellek tablosu sekmesine geçerek adres/bayt (küçük-endian) ve struct dolgusunu gösterin.
5. Atölye'de kendi örneğinizi yazın; **"Bağlantıyı kopyala"** ile kodu LMS'e/öğrencilere gönderin (kod bağlantının içindedir, sunucuya gitmez).

Önerilen akış (45 dk): Problem (3 dk) → Isınma sorusu, el kaldırarak (3 dk) → Gösterimler (10 dk) → Çözümlü örnek (7 dk) → 3–4 alıştırma, sınıfça (15 dk) → Özet (5 dk).

### B) Laboratuvarda bireysel / ikişerli çalışma

- Öğrenciler modülü kendi hızında yürütür; **kodlama görevleri** ve **bütünleştirme** görevleri laboratuvar çalışmasıdır.
- Kodlama görevi gizli sınamalarla denetlenir: sabit çıktı yazdırarak geçilemez, sızıntı/dangling/NULL hataları satır numarasıyla bildirilir.
- Öğrenci takıldığında yardım isteyin: ekranında **hangi kademe geri bildirimde** olduğuna ve **başarısız sınamanın bellek görüntüsüne** bakmak çoğu zaman sorunu gösterir.
- **Paylaşılan bilgisayar:** giriş yapılmışsa işiniz bitince "Çıkış yap" deyin (yerel ilerleme silinir). Girişsiz kullanımda ilerleme o tarayıcıda kalır.

### C) Ders dışı / sınav öncesi tekrar

- **Tekrar** sayfası, öğrencinin yanlış yaptığı konulardan soru seçer. Bir soru tekrarda **iki kez doğru** çözülünce listeden çıkar.
- **Kavram yanılgıları** sayfası: yedi yanılgının doğrusu ve çalıştırılabilir karşı örneği.
- Bağlantıyı dersin LMS sayfasında paylaşın.

## 3. Kavram yanılgıları ve ölçüldüğü yerler

| Yanılgı | Doğrusu | Modül |
|---|---|---|
| `int *p;` ile `*p = 5;` daki `*` aynı işi yapar | İlki tür bildirir, ikincisi adresteki değere erişir | 2 |
| Pointer tanımlanınca otomatik bir değişkeni gösterir | Başlatılmamış pointer çöp adres tutar | 2 |
| `p = q` gösterilen değerleri kopyalar | Yalnızca adres kopyalanır | 2 |
| `p+1` adresi 1 bayt artırır | `sizeof(*p)` kadar ilerler | 3 |
| Dizi ve pointer aynı şeydir | Dizi adı sabit adres; `sizeof` farklı | 3 |
| Fonksiyonda parametreyi değiştirmek çağıranı değiştirir | Yalnızca adres geçirilirse | 4 |
| `free(p)` sonrası `p` NULL olur | `p` eski adresi tutar (dangling) | 5 |

Her yanılgı **en az 3 alıştırmada** yanlış şık olarak etiketlenmiştir; öğrenci bu şıkkı seçince yanılgının adı ve açıklaması gösterilir,
**Tekrar** sayfası bu etiketlere göre soru seçer.

## 4. Değerlendirme

- **Ön test** (Form A) başlamadan önce, **son test** (Form B) 5. modülden sonra çözülür. Her test 8 bilgi sorusu + 6 ifadelik 5'li ölçek
  (kaygı, öz yeterlik, hata ayıklama alışkanlığı) içerir; geri bildirim verilmez.
- Sonuçlar öğrenciye `/olcek` sayfasında gösterilir. Giriş yapan öğrencilerin verileri veritabanında `progress` tablosunda
  (`t:pre`, `t:post` anahtarları) saklanır; toplu analiz için veritabanından sorgulanabilir.
- Not: Rapordaki anket küçük bir örnekleme (12 öğrenci) dayanır; uygulamanın etkisini değerlendirirken kendi sınıfınızdaki ön/son test farkını kullanın.

## 5. Bilmeniz gerekenler (sınırlar)

- Bu ortamdaki yorumlayıcı standart C/C++'ın **öğretim için seçilmiş bir alt kümesini** çalıştırır (`scanf`, `switch`, `goto`, `static` yerel, fonksiyon pointer'ı yok).
- **Tanımsız davranışı hemen gösterir.** Gerçek derleyici (GCC/MinGW) çoğu zaman sessizce devam eder. Arayüzde her hata için "Gerçek derleyicide ne olurdu?" kutusu vardır; laboratuvarda aynı kodu IDE'de çalıştırıp farkı göstermeniz çok öğreticidir.
- **Adresler örnektir.** Derleyiciden derleyiciye (ve her çalıştırmada) değişir; `long` boyutu ve `%p` biçimi de platforma bağlıdır.
- Şifre sıfırlama yoktur (e-posta servisi gerekir). Öğrencilere şifrelerini not almalarını söyleyin; giriş yapmadan da kullanabilirler.

## 6. Teknik destek ve içerik güncelleme

Kaynak kod ve ayrıntılar `README.md` dosyasındadır. İçerik (alıştırma, kodlama görevi, örnek) **veri dosyalarına** eklenir; testler her yeni alıştırmanın
doğru cevabını yorumlayıcıdan doğrular, böylece yanlış bir cevap anahtarı yayınlanamaz. Hata bildirimi ve içerik isteği için proje ekibiyle iletişime geçin
(Hüseyin Eren ÇEYKEL, Yunus DELİBAŞ).
