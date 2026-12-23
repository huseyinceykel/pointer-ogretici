import type { MisId, Misconception } from "./types";

// Rapordaki "Kavram yanılgıları" tablosu (7 madde) — her biri için örnek ve karşı örnek.
export const MISCONCEPTIONS: Misconception[] = [
  {
    id: "m-star",
    module: 2,
    wrong: "`int *p;` satırındaki `*` ile `*p = 5;` satırındaki `*` aynı işi yapar.",
    right: "İlki bir tür bildirir (\"p bir int pointer'ıdır\"), ikincisi pointer'ın gösterdiği adresteki değere erişir.",
    explain:
      "Aynı simge iki farklı bağlamda kullanılır. Bildirimde `int *p` demek \"p, int adresi tutan bir değişkendir\" demektir; henüz hiçbir şeye erişilmez. Sonradan yazılan `*p` ise p'nin tuttuğu adrese gidip oradaki değeri okur ya da yazar (dereference).",
    code: `#include <stdio.h>

int main() {
    int x = 5;
    int *p = &x;   // * : tür bildirimi (p bir int pointer'ı)
    *p = 9;        // * : p'nin gösterdiği yere eriş
    printf("%d\\n", x);
    return 0;
}`,
  },
  {
    id: "m-auto",
    module: 2,
    wrong: "Pointer tanımlanınca otomatik olarak bir değişkeni gösterir.",
    right: "Başlatılmamış bir pointer rastgele (çöp) bir adres tutar; bu adrese erişmek tehlikelidir.",
    explain:
      "Pointer da sıradan bir değişkendir: ona bir adres atamazsan içinde o bellek gözünde kalmış çöp değer durur. Böyle bir pointer'ı dereference etmek (wild pointer) tanımsız davranıştır: program çökebilir ya da sessizce yanlış çalışabilir. Güvenli alışkanlık: ya geçerli bir adres ver ya da `NULL` ile başlat.",
    code: `#include <stdio.h>

int main() {
    int *p;      // başlatılmadı: içinde çöp adres var
    *p = 5;      // wild pointer: geçersiz yere yazma
    return 0;
}`,
  },
  {
    id: "m-copy",
    module: 2,
    wrong: "`p = q` ataması, gösterilen değerleri kopyalar.",
    right: "Yalnızca adres kopyalanır; artık iki pointer de aynı yeri gösterir.",
    explain:
      "`p = q` pointer'ın içindeki adresi kopyalar. Gösterilen değerler kopyalanmaz. Değeri kopyalamak istiyorsan `*p = *q` yazmalısın.",
    code: `#include <stdio.h>

int main() {
    int a = 1, b = 2;
    int *p = &a;
    int *q = &b;
    p = q;        // yalnızca adres kopyalanır
    *p = 9;       // artık b değişir, a değişmez
    printf("%d %d\\n", a, b);
    return 0;
}`,
  },
  {
    id: "m-plus1",
    module: 3,
    wrong: "`p+1` adresi 1 bayt artırır.",
    right: "`p+1`, `sizeof(*p)` bayt kadar ilerler (int için 4, double için 8).",
    explain:
      "Pointer aritmetiği türe duyarlıdır: `p + n`, p'nin adresine `n * sizeof(*p)` bayt ekler. Böylece `p + 1` her zaman \"bir sonraki eleman\" anlamına gelir.",
    code: `#include <stdio.h>

int main() {
    int a[3] = {10, 20, 30};
    int *p = a;
    char *c = (char *)p;
    printf("%d\\n", (int)((char *)(p + 1) - c));   // 4 bayt
    return 0;
}`,
  },
  {
    id: "m-array",
    module: 3,
    wrong: "Dizi ve pointer tamamen aynı şeydir.",
    right: "Dizi adı çoğu yerde ilk elemanın adresine dönüşür ama sabit bir adrestir; `sizeof` sonuçları da farklıdır.",
    explain:
      "`a` bir dizi, `p` bir pointer olsun: `sizeof(a)` tüm dizinin bayt sayısıdır, `sizeof(p)` ise yalnızca adres boyutudur (8). Ayrıca `p = p + 1` yapılabilir ama `a = a + 1` yapılamaz: dizi adı değiştirilemez.",
    code: `#include <stdio.h>

int main() {
    int a[10];
    int *p = a;
    printf("%d %d\\n", (int)sizeof(a), (int)sizeof(p));
    return 0;
}`,
  },
  {
    id: "m-param",
    module: 4,
    wrong: "Fonksiyonda parametreyi değiştirmek, çağıran taraftaki değişkeni değiştirir.",
    right: "Parametre bir kopyadır; çağıranın değişkeni yalnızca adresi geçirirsek (pointer ile) değişir.",
    explain:
      "C'de argümanlar değerle geçirilir: fonksiyon kendi kopyasıyla çalışır. Çağıranın değişkenini değiştirmek için adresini (`&x`) geçirip fonksiyonda `*p` ile yazman gerekir.",
    code: `#include <stdio.h>

void artir(int n) {
    n = n + 1;      // yalnızca kopya değişir
}

int main() {
    int x = 5;
    artir(x);
    printf("%d\\n", x);   // hâlâ 5
    return 0;
}`,
  },
  {
    id: "m-free",
    module: 5,
    wrong: "`free(p)` sonrasında `p` NULL olur.",
    right: "`p` eski adresi tutmaya devam eder (dangling pointer); belleği artık kullanamazsın.",
    explain:
      "free yalnızca belleği geri verir; pointer değişkenin içeriği değişmez. Eski adres artık geçersizdir ama p hâlâ onu gösterir. Güvenli alışkanlık: `free(p); p = NULL;`.",
    code: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int *p = (int *)malloc(sizeof(int));
    *p = 5;
    free(p);
    printf("%d\\n", p == NULL);   // 0: p hâlâ eski adresi tutuyor
    p = NULL;                    // güvenli alışkanlık
    return 0;
}`,
  },
];

export const MIS_BY_ID = Object.fromEntries(MISCONCEPTIONS.map((m) => [m.id, m])) as Record<MisId, Misconception>;
