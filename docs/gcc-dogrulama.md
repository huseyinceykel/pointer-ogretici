# Yorumlayıcının GCC ile Doğrulanması

**Soru:** Uygulamadaki C yorumlayıcısı, gerçek bir derleyiciyle aynı sonucu veriyor mu? (Rapor: "kod örnekleri standart C/C++ ile aynı sonucu vermeli".)

**Yöntem (22 Aralık 2026):** Uygulamadaki **tüm program örnekleri** (gösterim, çözümlü örnek, problem, alıştırma kodları, 17 kodlama görevinin çözümü + gizli sınamaları, bütünleştirme çözümleri; toplam **133 program**) yorumlayıcıda çalıştırıldı, sonra aynı kaynaklar bir Linux ortamında **GCC / G++ 15.2** ile (`-w`, C: `gnu11`, C++: `gnu++17`) derlenip çalıştırıldı ve standart çıktılar karşılaştırıldı.

| Sonuç | Sayı |
|---|---|
| Yorumlayıcı hatasız çalıştırdı ve **GCC çıktısıyla birebir aynı** | **116** |
| Çıktı farkı | **0** |
| Boşluklu "eksik tamamlama" alıştırması (`___` içerir, bilerek derlenmez) | 7 |
| Yorumlayıcının bilerek hata gösterdiği programlar (hata bulma alıştırmaları) | 10 |

**Hata bulma alıştırmaları (10):** Bunlar tanımsız davranış içerir. GCC'de 8'i gerçekten çöker (`SIGSEGV` 139 veya `abort` 134: wild/NULL pointer, dizi taşması, yerel adres, double free, bozuk heap). **2'si (`m5-e6`, `m5-e10`, free sonrası okuma) GCC'de hatasız bitti**; gerçek programlarda `use-after-free` çoğu zaman "çalışıyor gibi" görünür ve bu yüzden tehlikelidir. Uygulama bunu bilerek **hata olarak gösterir** ve öğrencinin neden hata sayıldığını açıklar.

## Sınırlar

- **Adresler simüle edilir.** Gerçek programda adresler (ASLR, yığın/öbek konumu) çalıştırmadan çalıştırmaya farklıdır; uygulama gerçekçi ama sabit adresler gösterir. Doğrulanan şey **davranış ve çıktıdır**, adres değerleri değil. Hiçbir örnek `%p` ile adres yazdırmaz.
- **Kapsam:** Yalnızca uygulamadaki 133 programdır. Öğrencinin Atölye'de yazdığı rastgele kod için aynı garanti verilemez; yorumlayıcı bir C **alt kümesini** destekler (bkz. Atölye sayfasındaki liste).
- Platforma bağlı davranışlar (`sizeof(long)`, hizalama) 64-bit Linux (LP64) varsayımıyla uyumludur; Windows (LLP64) derleyicilerinde `long` farklı olabilir.

## Yeniden üretme

`src/content` içindeki örnekler çıkarılıp `gcc -w` ile derlenerek çıktılar karşılaştırılır. Sonuçlar bu belgedeki tablodur; betik ve ham çıktılar projeye eklenmemiştir.
