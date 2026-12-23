import type { Step } from "./types";

type ExampleStep = Extract<Step, { kind: "example" }>;

const H = "#include <stdio.h>\n\n";
const HL = "#include <stdio.h>\n#include <stdlib.h>\n\n";

/**
 * Çözümlü örnekler (Merrill: gösterim → çözümlü örnek → desteği azaltarak uygulama).
 * Her örnek bir problemi **adım adım düşünme yöntemiyle** çözer; öğrenci ardından benzer alıştırmalarda
 * aynı yöntemi kendisi uygular.
 */
export const WORKED_EXAMPLES: Record<number, ExampleStep[]> = {
  1: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: bellek haritasını kendin çıkar",
      body: [
        "**Problem:** `int a`, `char b`, `double c` değişkenleri bellekte ne kadar yer kaplar ve içlerinde hangi baytlar durur?",
        "**Yöntem:**\n- 1) Her değişkenin türüne bak → boyutunu söyle (`int` 4, `char` 1, `double` 8).\n- 2) Değeri küçük-endian bayt dizisine çevir: `10` sayısı `0a 00 00 00` olarak saklanır (düşük bayt önce).\n- 3) Çalıştırırken **Bellek tablosu** sekmesine geç ve kendi tahminini baytlarla karşılaştır.",
        "Kodu adım adım çalıştır. `a` oluşunca tabloda `4 B · 0a 00 00 00`, `b` için `1 B · 5a` (`'Z'` = 90 = `0x5a`) görmelisin.",
      ],
      code: `${H}int main() {\n    int a = 10;\n    char b = 'Z';\n    double c = 2.5;\n    printf("%d %d %d\\n", (int)sizeof(a), (int)sizeof(b), (int)sizeof(c));\n    return 0;\n}`,
      watch: ["a", "b", "sizeof(a)", "sizeof(c)"],
    },
  ],
  2: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: okları takip ederek değer bul",
      body: [
        "**Problem:** `q = p` ile `*q = *p + 1` sonrası `a` ve `*p` kaç olur?",
        "**Yöntem (her pointer sorusunda aynı):**\n- 1) Önce her pointer için **ok çiz**: `p → a`.\n- 2) `q = p` satırında yalnızca **adres kopyalanır**: `q` de `a`'yı gösterir. Değerler kopyalanmaz.\n- 3) `*q`, `*p` ve `a` **aynı kutunun üç adıdır**. Biri değişirse hepsi değişir.\n- 4) Sağ taraf (`*p + 1`) önce hesaplanır, sonra sol tarafa yazılır.",
        "Çalıştırırken `q = p` satırında `q` hücresinin `p` ile **aynı adresi** tuttuğuna ve okun aynı kutuya çıktığına dikkat et.",
      ],
      code: `${H}int main() {\n    int a = 4;\n    int *p = &a;\n    int *q = p;\n    *q = *p + 1;\n    printf("%d %d\\n", a, *p);\n    return 0;\n}`,
      watch: ["a", "*p", "*q", "p == q"],
    },
  ],
  3: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: pointer dizide yürürken toplam",
      body: [
        "**Problem:** `p` pointer'ıyla dizinin elemanlarını sırayla toplayıp `s`'ye ekle.",
        "**Yöntem:**\n- 1) `p = a` → p ilk elemanı gösterir (`a[0]`).\n- 2) `*p` o elemanın **değeri**dir; `p++` bir sonraki elemana (`sizeof(int)` = 4 bayt ileri) geçirir.\n- 3) Her adımdan sonra `p` değerinin 4 bayt arttığını **Bellek tablosu**nda gör.",
        "Şemada `p`'nin okunun her `p++` ile bir kutu sağa kaydığını izle. Toplam 2 + 4 + 6 = 12 olacak.",
      ],
      code: `${H}int main() {\n    int a[3] = {2, 4, 6};\n    int *p = a;\n    int s = 0;\n    s += *p;\n    p++;\n    s += *p;\n    p++;\n    s += *p;\n    printf("%d\\n", s);\n    return 0;\n}`,
      watch: ["*p", "s", "p - a"],
    },
  ],
  4: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: iki çerçeveyi izleyerek takas",
      body: [
        "**Problem:** `takas(&x, &y)` çağrısında bellekte iki fonksiyon çerçevesi var. Değerler nerede, ne zaman değişiyor?",
        "**Yöntem:**\n- 1) `main` çerçevesi: `x = 4`, `y = 9`.\n- 2) Çağrıda yeni çerçeve açılır: `a` ve `b` pointer'ları **adres** tutar (kopya değer değil).\n- 3) `*a = *b` ile okun gösterdiği **main'deki kutuya** yazılır.\n- 4) Fonksiyon bitince çerçeve yok olur ama main'deki değişiklikler kalır.",
        "Okların `takas` çerçevesinden `main`'deki kutulara uzandığını ve `gecici` yerel değişkeninin yalnızca takas çerçevesinde yaşadığını gör.",
      ],
      code: `${H}void takas(int *a, int *b) {\n    int gecici = *a;\n    *a = *b;\n    *b = gecici;\n}\n\nint main() {\n    int x = 4, y = 9;\n    takas(&x, &y);\n    printf("%d %d\\n", x, y);\n    return 0;\n}`,
      watch: ["*a", "*b"],
    },
  ],
  5: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: ayır, kullan, geri ver, NULL yap",
      body: [
        "**Problem:** Öbekte iki `int` yer ayırıp toplamlarını yazdır; belleği güvenle geri ver.",
        "**Yöntem (dinamik belleğin 4 adımı):**\n- 1) **Ayır:** `malloc(2 * sizeof(int))` → bayt sayısı = eleman sayısı × tür boyutu.\n- 2) **Kullan:** `p[0]`, `p[1]` ile doldur; blok sınırları dışına çıkma.\n- 3) **Geri ver:** `free(p)` → blok \"serbest bırakıldı\" olur ama `p` hâlâ eski adresi tutar.\n- 4) **Güvenceye al:** `p = NULL` → artık kazara kullanılırsa NULL hatası ile hemen yakalanır.",
        "Son adımda öbekteki bloğun solduğunu ve `p`'nin NULL olduğunu gör. Ayrıca program sonunda sızıntı uyarısı **çıkmadığını** kontrol et.",
      ],
      code: `${HL}int main() {\n    int *p = (int *)malloc(2 * sizeof(int));\n    p[0] = 5;\n    p[1] = 6;\n    printf("%d\\n", p[0] + p[1]);\n    free(p);\n    p = NULL;\n    return 0;\n}`,
      watch: ["p", "p == NULL"],
    },
  ],
  6: [
    {
      id: "ornek",
      kind: "example",
      title: "Çözümlü örnek: iki düğümlü listeyi elle bağla",
      body: [
        "**Problem:** `a → b → NULL` biçiminde iki düğümlü bir liste kur ve ikinci düğümün değerine `a` üzerinden ulaş.",
        "**Yöntem:**\n- 1) Her düğüm için `malloc(sizeof(struct Node))`.\n- 2) Alanları doldur: `val` değerini, `next` ise **bir sonraki düğümün adresini** (son düğümde `NULL`).\n- 3) `a->next->val`: önce `a->next` (b'nin adresi), sonra onun `val`'ı.\n- 4) Bellek tablosunda her düğümün `val` + dolgu + `next` olmak üzere 16 bayt tuttuğuna bak.",
        "Oklar `a → b` ve `b → NULL` zincirini gösterir. Sonunda iki `free` ile her düğümü ayrı ayrı geri ver.",
      ],
      code: `${HL}struct Node {\n    int val;\n    struct Node *next;\n};\n\nint main() {\n    struct Node *a = (struct Node *)malloc(sizeof(struct Node));\n    struct Node *b = (struct Node *)malloc(sizeof(struct Node));\n    a->val = 1;\n    a->next = b;\n    b->val = 2;\n    b->next = NULL;\n    printf("%d\\n", a->next->val);\n    free(a);\n    free(b);\n    return 0;\n}`,
      watch: ["a->val", "a->next == b"],
    },
  ],
};
