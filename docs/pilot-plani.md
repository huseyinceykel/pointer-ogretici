# Pilot Çalışma Planı — İşaretçi Atölyesi

**Amaç:** Uygulamanın (1) kullanılabilirliğini, (2) öğrenme etkisine dair ilk işaretleri ve (3) geri bildirimlerin anlaşılırlığını küçük bir öğrenci grubuyla sınamak. Bu bir **pilot**tur; sonuçlar genelleme için değil, tasarımı iyileştirmek içindir (ADDIE: Değerlendirme).

> Bu belge bir plan şablonudur. Henüz uygulanmamıştır; aşağıdaki tablolarda **sonuç yoktur**. Gerçek öğrenciyle çalışmadan önce kurumun etik/KVKK süreçlerinden izin alın.

## 1. Araştırma soruları

1. Öğrenciler görevleri yardım almadan tamamlayabiliyor mu? Nerede takılıyorlar?
2. Geri bildirimler (kavram yanılgısı açıklaması, ipucu, çözümlü açıklama) anlaşılıyor mu?
3. Ön testten son teste puan, kaygı ve öz yeterlikte yönlü bir değişim var mı?
4. Kullanılabilirlik algısı nedir (SUS)?

## 2. Katılımcılar ve süre

| Bileşen | Kişi | Süre |
|---|---|---|
| Sesli düşünme + gözlem (yüz yüze/ekran paylaşımı) | 3–5 birinci sınıf öğrencisi, C/C++ dersini alan veya yeni almış | 45–60 dk / kişi |
| Ön/son test (kendi başına) | Mümkünse ≥ 10 öğrenci | Ön: ~8 dk; son: ~8 dk |
| SUS anketi | Sesli düşünme katılımcıları + isteyenler | ~3 dk |

Örneklem küçüktür; sonuçlar betimsel sunulur (ortalama, aralık, bireysel örnekler). Anlamlılık testi yapılmaz veya yalnızca "yönlü eğilim" olarak yorumlanır.

## 3. Prosedür (sesli düşünme oturumu)

1. **Karşılama ve onam** (5 dk): Aşağıdaki onam metni okunur, gönüllülük vurgulanır.
2. **Ön test** (`/olcek` → Ön testi başlat) (8 dk).
3. **Görevler** (30 dk), araştırmacı müdahale etmez, yalnızca "ne düşünüyorsun?" diye sorar:
   - G1: Modül 2'yi (Pointer temelleri) aç; ilk gösterimi izle ve bir tahmin alıştırması çöz.
   - G2: Bilerek **yanlış** cevap ver; geri bildirimi oku ve neyi anladığını anlat.
   - G3: Atölye'de `int *p; *p = 5;` yaz, çalıştır ve hata mesajını açıkla.
   - G4: Bir kodlama görevini çöz (ör. `topla`); hatalı çözümden sonra geri bildirimle düzelt.
   - G5: Telefon ekranında aynı modülü aç; kod ve bellek görünümüne geçiş kolay mı?
4. **Son test** (8 dk) ve **SUS** (3 dk).
5. **Kısa görüşme** (5 dk): En çok neyi sevdin / en çok nerede takıldın / değiştirmek istediğin tek şey?

## 4. Gözlem formu (her görev için doldurulur)

| Katılımcı kodu | Görev | Tamamladı mı (E/H) | Süre (dk) | Takıldığı nokta | Sesli düşünmeden not | Geri bildirimi anladı mı (E/K/H) | Önem (1–3) |
|---|---|---|---|---|---|---|---|
| P1 | G1 | | | | | | |
| P1 | G2 | | | | | | |

**Önem derecesi:** 1 = küçük sorun, 2 = görevi zorlaştırıyor, 3 = görevi engelliyor.

## 5. SUS (System Usability Scale)

Her ifade için 1 (Hiç katılmıyorum) – 5 (Tamamen katılıyorum) işaretlenir. (Brooke, 1996; maddeler Türkçeye bu çalışma için uyarlanmıştır; yayımlanmış bir Türkçe uyarlama kullanılacaksa onunla değiştirin.)

1. Bu uygulamayı sık kullanmak isterim.
2. Uygulamayı gereksiz yere karmaşık buldum.
3. Uygulamanın kullanımı kolaydı.
4. Uygulamayı kullanabilmek için teknik bir kişinin yardımına ihtiyaç duyarım.
5. Uygulamadaki işlevlerin iyi bütünleştirildiğini düşündüm.
6. Uygulamada çok fazla tutarsızlık olduğunu düşündüm.
7. Çoğu insanın bu uygulamayı çok çabuk kullanmayı öğreneceğini düşünüyorum.
8. Uygulamayı kullanmayı çok zahmetli buldum.
9. Uygulamayı kullanırken kendime güvendim.
10. Uygulamayı kullanmaya başlamadan önce çok şey öğrenmem gerekti.

**Puanlama:** Tek numaralı maddeler için (puan − 1), çift numaralılar için (5 − puan) hesaplanır; toplam 2,5 ile çarpılır (0–100). Yaklaşık **68** ortalama kabul edilir; 80 üstü iyi.

## 6. Veri toplama ve analiz

| Veri | Kaynak | Analiz |
|---|---|---|
| Ön/son test puanı (8 soru), kaygı, öz yeterlik, hata ayıklama alışkanlığı | `/olcek` sayfası; öğrenci **"Sonuçlarımı kopyala"** ile paylaşır | Bireysel ön→son fark; ortalama ve aralık |
| Takılma noktaları, süre | Gözlem formu | Sorun listesi, önem derecesine göre sıralama |
| SUS | Anket | SUS puanı (kişi başı ve ortalama) |
| Görüşme notları | Araştırmacı | Tema çıkarma (olumlu / sorun / öneri) |

Ön ve son test **paralel formlar** (A/B) kullanır; aynı soru iki kez gelmez. Son testte kaygının düşmesi tek başına başarı kanıtı değildir (küçük örneklem, kontrol grubu yok).

**Başarı ölçütleri (önceden belirlenir):**
- Görevlerin ≥ %80'i yardımsız tamamlanır.
- Önem derecesi 3 olan sorun kalmaz veya düzeltilir.
- SUS ortalaması ≥ 68.
- Ön→son testte katılımcıların çoğunda puan artışı gözlenir (yönlü).

## 7. Katılımcı bilgilendirme ve onam metni

> **Gönüllü Katılım Formu.** Bu çalışma, Kastamonu Üniversitesi Bilgisayar Mühendisliği'nde yürütülen bir ders projesi kapsamında, C/C++ işaretçilerini öğretmek için geliştirilen bir web uygulamasını denemek amacıyla yapılmaktadır. Oturum yaklaşık 60 dakika sürer. Uygulamayı kullanırken düşüncelerinizi sesli söylemeniz ve kısa testler çözmeniz istenecektir. **Sizi değil, uygulamayı test ediyoruz;** yanlış cevap veya zorlanma bir sorun değil, bizim için değerli bilgidir.
> Katılım **gönüllüdür**; istediğiniz an, gerekçe göstermeden ayrılabilirsiniz ve bu durum dersinizi hiçbir şekilde etkilemez. Toplanan veriler (test puanları, anket yanıtları, gözlem notları) **ad ve e-posta olmadan, katılımcı koduyla (P1, P2…)** kaydedilir; yalnızca ders projesi raporunda **toplu** biçimde kullanılır. Ses/ekran kaydı **yalnızca açık izninizle** alınır ve proje bitiminde silinir. Veri silme talebiniz için araştırmacılara ulaşabilirsiniz.
> Katılımcı: ☐ Okudum, anladım ve **gönüllü olarak katılmayı kabul ediyorum.** ☐ Ses/ekran kaydına izin veriyorum. ☐ İzin vermiyorum.
> Katılımcı kodu: ______  Tarih: ______ &nbsp;&nbsp; Araştırmacı: ______

## 8. Sonuç tabloları (pilot sonrası doldurulacak)

| Katılımcı | Ön puan (/8) | Son puan (/8) | Ön kaygı | Son kaygı | Ön öz yeterlik | Son öz yeterlik | SUS |
|---|---|---|---|---|---|---|---|
| P1 | | | | | | | |

| # | Sorun | Önem | Kaç kişide | Yapılan düzeltme |
|---|---|---|---|---|
| 1 | | | | |

## 9. Etik ve gizlilik notları

- Kurumun etik kurulu/birim izni gerekiyorsa pilottan önce alınır.
- Uygulamada giriş **zorunlu değildir**; pilotta hesap açmadan da kullanılabilir.
- Hocanın notu veya dersin değerlendirmesi pilota bağlanmaz; katılım gönüllüdür.
