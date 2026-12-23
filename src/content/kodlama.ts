import type { Step } from "./types";

type CodeStep = Extract<Step, { kind: "code" }>;

const IO = "#include <stdio.h>\n";
const IO_LIB = "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n";
const NODE = "struct Node {\n    int val;\n    struct Node *next;\n};\n\n";

/** Modül numarasına göre kodlama görevleri (bütünleştirme adımından önce eklenir). */
export const CODE_TASKS: Record<number, CodeStep[]> = {
  1: [
    {
      id: "kod-bayt",
      kind: "code",
      title: "Tür boyutlarını topla",
      task: [
        "`toplamBayt` fonksiyonunu yaz: `int`, `char` ve `double` türlerinin bellekte kapladığı **toplam bayt sayısını** döndürsün.",
        "Sayıyı kendin yazma; her tür için `sizeof` kullan.",
      ],
      starter: `${IO}\n// int + char + double türlerinin toplam bayt sayısı\nint toplamBayt() {\n    return 0;\n}\n`,
      tests: [{ label: "toplam 13 bayt", main: 'int main() {\n    printf("%d\\n", toplamBayt());\n    return 0;\n}', expect: "13" }],
      must: [
        { re: "sizeof\\s*\\(\\s*int\\s*\\)", desc: "`sizeof(int)`" },
        { re: "sizeof\\s*\\(\\s*char\\s*\\)", desc: "`sizeof(char)`" },
        { re: "sizeof\\s*\\(\\s*double\\s*\\)", desc: "`sizeof(double)`" },
      ],
      hint: "`return sizeof(int) + sizeof(char) + sizeof(double);`",
      solution: `${IO}\nint toplamBayt() {\n    return sizeof(int) + sizeof(char) + sizeof(double);\n}\n`,
    },
    {
      id: "kod-ayni-yer",
      kind: "code",
      title: "Aynı bellek yeri mi?",
      task: [
        "`ayniYerMi(int *a, int *b)` fonksiyonunu yaz: `a` ve `b` **aynı adresi** gösteriyorsa 1, değilse 0 döndürsün.",
        "Dikkat: değerleri değil, **adresleri** karşılaştırmalısın.",
      ],
      starter: `${IO}\nint ayniYerMi(int *a, int *b) {\n    // buraya yaz\n    return 0;\n}\n`,
      tests: [
        { label: "iki ayrı değişken, aynı değer", main: 'int main() {\n    int x = 5, y = 5;\n    printf("%d %d\\n", ayniYerMi(&x, &y), ayniYerMi(&x, &x));\n    return 0;\n}', expect: "0 1" },
        { label: "dizi elemanları", main: 'int main() {\n    int a[2] = {1, 1};\n    printf("%d %d\\n", ayniYerMi(&a[0], &a[1]), ayniYerMi(a, &a[0]));\n    return 0;\n}', expect: "0 1" },
      ],
      hint: "`return a == b;` — `*a == *b` değil.",
      solution: `${IO}\nint ayniYerMi(int *a, int *b) {\n    return a == b;\n}\n`,
    },
  ],

  2: [
    {
      id: "kod-ikiye-katla",
      kind: "code",
      title: "Pointer ile ikiye katla",
      task: ["`void ikiyeKatla(int *p)` fonksiyonunu yaz: `p`'nin gösterdiği değişkenin değerini **iki katına** çıkarsın."],
      starter: `${IO}\nvoid ikiyeKatla(int *p) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "4 → 8", main: 'int main() {\n    int x = 4;\n    ikiyeKatla(&x);\n    printf("%d\\n", x);\n    return 0;\n}', expect: "8" },
        { label: "negatif ve sıfır", main: 'int main() {\n    int a = -3, b = 0;\n    ikiyeKatla(&a);\n    ikiyeKatla(&b);\n    printf("%d %d\\n", a, b);\n    return 0;\n}', expect: "-6 0" },
        { label: "iki kez çağır", main: 'int main() {\n    int z = 5;\n    ikiyeKatla(&z);\n    ikiyeKatla(&z);\n    printf("%d\\n", z);\n    return 0;\n}', expect: "20" },
      ],
      must: [{ re: "\\*\\s*p", desc: "`*p` ile pointer üzerinden yazma/okuma" }],
      hint: "`*p = *p * 2;` — sol taraftaki `*p` yazar, sağdaki okur.",
      solution: `${IO}\nvoid ikiyeKatla(int *p) {\n    *p = *p * 2;\n}\n`,
    },
    {
      id: "kod-buyuk",
      kind: "code",
      title: "Büyüğün adresini döndür",
      task: [
        "`int *buyuk(int *a, int *b)` fonksiyonunu yaz: iki pointer'ın gösterdiği değerlerden **büyük olanın adresini** döndürsün.",
        "Değeri değil **adresi** döndürmelisin: sınama programı dönen pointer üzerinden değişkeni değiştirecek.",
      ],
      starter: `${IO}\nint *buyuk(int *a, int *b) {\n    // buraya yaz\n    return a;\n}\n`,
      tests: [
        { label: "y büyük", main: 'int main() {\n    int x = 3, y = 9;\n    int *p = buyuk(&x, &y);\n    *p = 0;\n    printf("%d %d\\n", x, y);\n    return 0;\n}', expect: "3 0" },
        { label: "x büyük", main: 'int main() {\n    int x = 8, y = 2;\n    int *p = buyuk(&x, &y);\n    *p = 0;\n    printf("%d %d\\n", x, y);\n    return 0;\n}', expect: "0 2" },
      ],
      hint: "`if (*a > *b) return a; return b;`",
      solution: `${IO}\nint *buyuk(int *a, int *b) {\n    if (*a > *b) return a;\n    return b;\n}\n`,
    },
    {
      id: "kod-guvenli",
      kind: "code",
      title: "NULL'a karşı güvenli ol",
      task: [
        "`void guvenliSifirla(int *p)` fonksiyonunu yaz: `p` geçerliyse gösterdiği değeri 0 yapsın; **NULL ise hiçbir şey yapmadan** dönsün (program çökmemeli).",
      ],
      starter: `${IO}\nvoid guvenliSifirla(int *p) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "normal ve NULL", main: 'int main() {\n    int x = 7;\n    guvenliSifirla(&x);\n    guvenliSifirla(NULL);\n    printf("%d\\n", x);\n    return 0;\n}', expect: "0" },
        { label: "NULL pointer değişkeni", main: 'int main() {\n    int *q = NULL;\n    guvenliSifirla(q);\n    printf("tamam\\n");\n    return 0;\n}', expect: "tamam" },
      ],
      hint: "`if (p != NULL) { *p = 0; }`",
      solution: `${IO}\nvoid guvenliSifirla(int *p) {\n    if (p != NULL) {\n        *p = 0;\n    }\n}\n`,
    },
  ],

  3: [
    {
      id: "kod-topla",
      kind: "code",
      title: "Pointer aritmetiğiyle topla",
      task: [
        "`int topla(int *a, int n)` fonksiyonunu yaz: dizinin `n` elemanını toplasın.",
        "**Köşeli parantez (`a[i]`) kullanma;** yalnızca `*(a + i)` ya da pointer'ı ilerleten bir yöntemle yaz.",
      ],
      starter: `${IO}\nint topla(int *a, int n) {\n    // buraya yaz\n    return 0;\n}\n`,
      tests: [
        { label: "1+2+3+4", main: 'int main() {\n    int v[4] = {1, 2, 3, 4};\n    printf("%d\\n", topla(v, 4));\n    return 0;\n}', expect: "10" },
        { label: "tek eleman", main: 'int main() {\n    int v[1] = {5};\n    printf("%d\\n", topla(v, 1));\n    return 0;\n}', expect: "5" },
        { label: "negatif sayılar", main: 'int main() {\n    int v[3] = {2, -2, 7};\n    printf("%d\\n", topla(v, 3));\n    return 0;\n}', expect: "7" },
      ],
      forbid: [{ re: "\\[", desc: "köşeli parantez `[ ]` (pointer aritmetiği kullan)" }],
      hint: "`int s = 0; for (int i = 0; i < n; i++) s += *(a + i); return s;`",
      solution: `${IO}\nint topla(int *a, int n) {\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        s += *(a + i);\n    }\n    return s;\n}\n`,
    },
    {
      id: "kod-ters",
      kind: "code",
      title: "Diziyi yerinde ters çevir",
      task: [
        "`void tersCevir(int *a, int n)` fonksiyonunu yaz: dizinin elemanlarını **aynı dizinin içinde** ters sıraya çevirsin.",
        "İki pointer kullan: biri başta (`p`), biri sonda (`q`); birbirine yaklaşırken değerleri takas et. Köşeli parantez kullanma.",
      ],
      starter: `${IO}\nvoid tersCevir(int *a, int n) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "5 eleman", main: 'int main() {\n    int v[5] = {1, 2, 3, 4, 5};\n    tersCevir(v, 5);\n    for (int i = 0; i < 5; i++) printf("%d ", v[i]);\n    printf("\\n");\n    return 0;\n}', expect: "5 4 3 2 1" },
        { label: "çift sayıda eleman", main: 'int main() {\n    int v[2] = {7, 8};\n    tersCevir(v, 2);\n    printf("%d %d\\n", v[0], v[1]);\n    return 0;\n}', expect: "8 7" },
        { label: "tek eleman", main: 'int main() {\n    int v[1] = {9};\n    tersCevir(v, 1);\n    printf("%d\\n", v[0]);\n    return 0;\n}', expect: "9" },
      ],
      forbid: [{ re: "\\[", desc: "köşeli parantez `[ ]` (iki pointer kullan)" }],
      hint: "`int *p = a; int *q = a + n - 1; while (p < q) { int t = *p; *p = *q; *q = t; p++; q--; }`",
      solution: `${IO}\nvoid tersCevir(int *a, int n) {\n    int *p = a;\n    int *q = a + n - 1;\n    while (p < q) {\n        int t = *p;\n        *p = *q;\n        *q = t;\n        p++;\n        q--;\n    }\n}\n`,
    },
    {
      id: "kod-uzunluk",
      kind: "code",
      title: "strlen'i kendin yaz",
      task: [
        "`int uzunluk(char *s)` fonksiyonunu yaz: bir metnin karakter sayısını (sondaki `'\\0'` hariç) döndürsün.",
        "`strlen` **kullanma**: pointer'ı `'\\0'` karakterine gelene kadar ilerlet.",
      ],
      starter: `${IO}\nint uzunluk(char *s) {\n    // buraya yaz\n    return 0;\n}\n`,
      tests: [
        { label: "\"abc\"", main: 'int main() {\n    printf("%d\\n", uzunluk("abc"));\n    return 0;\n}', expect: "3" },
        { label: "boş metin", main: 'int main() {\n    printf("%d\\n", uzunluk(""));\n    return 0;\n}', expect: "0" },
        { label: "\"pointer\"", main: 'int main() {\n    char s[] = "pointer";\n    printf("%d\\n", uzunluk(s));\n    return 0;\n}', expect: "7" },
      ],
      forbid: [{ re: "strlen", desc: "`strlen` fonksiyonu" }],
      hint: "`int n = 0; while (*s != '\\0') { n++; s++; } return n;`",
      solution: `${IO}\nint uzunluk(char *s) {\n    int n = 0;\n    while (*s != '\\0') {\n        n++;\n        s++;\n    }\n    return n;\n}\n`,
    },
  ],

  4: [
    {
      id: "kod-minmax",
      kind: "code",
      title: "Birden fazla sonuç döndür",
      task: [
        "Bir fonksiyon yalnızca tek değer döndürebilir. `void minMax(int *a, int n, int *min, int *max)` fonksiyonunu yaz: dizinin **en küçük** ve **en büyük** elemanını, `min` ve `max` pointer'larının gösterdiği değişkenlere yazsın.",
      ],
      starter: `${IO}\nvoid minMax(int *a, int n, int *min, int *max) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "karışık dizi", main: 'int main() {\n    int v[4] = {4, 9, 1, 7};\n    int lo, hi;\n    minMax(v, 4, &lo, &hi);\n    printf("%d %d\\n", lo, hi);\n    return 0;\n}', expect: "1 9" },
        { label: "tek eleman", main: 'int main() {\n    int v[1] = {5};\n    int lo, hi;\n    minMax(v, 1, &lo, &hi);\n    printf("%d %d\\n", lo, hi);\n    return 0;\n}', expect: "5 5" },
        { label: "negatifler", main: 'int main() {\n    int v[3] = {-3, -8, 0};\n    int lo, hi;\n    minMax(v, 3, &lo, &hi);\n    printf("%d %d\\n", lo, hi);\n    return 0;\n}', expect: "-8 0" },
      ],
      hint: "Önce `*min = a[0]; *max = a[0];` ile başlat, sonra döngüde karşılaştır.",
      solution: `${IO}\nvoid minMax(int *a, int n, int *min, int *max) {\n    *min = a[0];\n    *max = a[0];\n    for (int i = 1; i < n; i++) {\n        if (a[i] < *min) *min = a[i];\n        if (a[i] > *max) *max = a[i];\n    }\n}\n`,
    },
    {
      id: "kod-bol",
      kind: "code",
      title: "Bölüm ve kalan",
      task: [
        "`int bol(int a, int b, int *kalan)` fonksiyonunu yaz: **bölümü döndürsün**, **kalanı** ise `kalan` pointer'ının gösterdiği değişkene yazsın.",
      ],
      starter: `${IO}\nint bol(int a, int b, int *kalan) {\n    // buraya yaz\n    return 0;\n}\n`,
      tests: [
        { label: "17 / 5", main: 'int main() {\n    int r;\n    int q = bol(17, 5, &r);\n    printf("%d %d\\n", q, r);\n    return 0;\n}', expect: "3 2" },
        { label: "tam bölünen", main: 'int main() {\n    int r;\n    int q = bol(20, 4, &r);\n    printf("%d %d\\n", q, r);\n    return 0;\n}', expect: "5 0" },
        { label: "bölünen küçük", main: 'int main() {\n    int r;\n    int q = bol(7, 10, &r);\n    printf("%d %d\\n", q, r);\n    return 0;\n}', expect: "0 7" },
      ],
      hint: "`*kalan = a % b; return a / b;`",
      solution: `${IO}\nint bol(int a, int b, int *kalan) {\n    *kalan = a % b;\n    return a / b;\n}\n`,
    },
    {
      id: "kod-takas-ref",
      kind: "code",
      title: "C++ referansıyla takas",
      task: [
        "Bu kez C++'taki **referans** parametreyle yaz: `void takas(int &a, int &b)` iki değişkenin değerini takas etsin.",
        "Sınama programında `takas(x, y)` şeklinde (adres operatörü olmadan) çağrılacak.",
      ],
      starter: `${IO}\nvoid takas(int &a, int &b) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "1 ve 2", main: 'int main() {\n    int x = 1, y = 2;\n    takas(x, y);\n    printf("%d %d\\n", x, y);\n    return 0;\n}', expect: "2 1" },
        { label: "iki kez takas", main: 'int main() {\n    int x = 5, y = 8;\n    takas(x, y);\n    takas(x, y);\n    printf("%d %d\\n", x, y);\n    return 0;\n}', expect: "5 8" },
      ],
      must: [{ re: "int\\s*&\\s*a", desc: "referans parametre `int &a`" }],
      hint: "Geçici bir değişken kullan: `int t = a; a = b; b = t;` — referans olduğu için çağıranın değişkenleri değişir.",
      solution: `${IO}\nvoid takas(int &a, int &b) {\n    int t = a;\n    a = b;\n    b = t;\n}\n`,
    },
  ],

  5: [
    {
      id: "kod-dizi-olustur",
      kind: "code",
      title: "Dinamik dizi oluştur",
      task: [
        "`int *diziOlustur(int n)` fonksiyonunu yaz: `malloc` ile **n tane `int`** ayırsın, elemanlara `1, 2, ..., n` değerlerini yazsın ve dizinin adresini döndürsün.",
        "Belleği **`main` serbest bırakacak**; sen fonksiyonda `free` yapma. Ayrıca yerel bir dizi döndürmeye çalışma: o dangling pointer olur.",
      ],
      starter: `${IO_LIB}\nint *diziOlustur(int n) {\n    // buraya yaz\n    return NULL;\n}\n`,
      tests: [
        { label: "n = 3", main: 'int main() {\n    int *a = diziOlustur(3);\n    int s = 0;\n    for (int i = 0; i < 3; i++) s += a[i];\n    printf("%d\\n", s);\n    free(a);\n    return 0;\n}', expect: "6" },
        { label: "n = 5", main: 'int main() {\n    int *a = diziOlustur(5);\n    printf("%d %d\\n", a[0], a[4]);\n    free(a);\n    return 0;\n}', expect: "1 5" },
        { label: "n = 1", main: 'int main() {\n    int *a = diziOlustur(1);\n    printf("%d\\n", a[0]);\n    free(a);\n    return 0;\n}', expect: "1" },
      ],
      must: [{ re: "malloc", desc: "`malloc` ile bellek ayırmalısın" }],
      hint: "`int *a = (int *)malloc(n * sizeof(int));` sonra döngüyle `a[i] = i + 1;` ve `return a;`",
      solution: `${IO_LIB}\nint *diziOlustur(int n) {\n    int *a = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) {\n        a[i] = i + 1;\n    }\n    return a;\n}\n`,
    },
    {
      id: "kod-kopyala",
      kind: "code",
      title: "Metni kopyala (strdup)",
      task: [
        "`char *kopyala(char *s)` fonksiyonunu yaz: metnin **öbekte yeni bir kopyasını** oluşturup adresini döndürsün (sondaki `'\\0'` için yer ayırmayı unutma!).",
        "Kopya, orijinal değişse bile etkilenmemeli. Belleği `main` serbest bırakır.",
      ],
      starter: `${IO_LIB}\nchar *kopyala(char *s) {\n    // buraya yaz\n    return NULL;\n}\n`,
      tests: [
        { label: "orijinali değiştir", main: 'int main() {\n    char a[] = "abc";\n    char *b = kopyala(a);\n    a[0] = \'X\';\n    printf("%s %s\\n", a, b);\n    free(b);\n    return 0;\n}', expect: "Xbc abc" },
        { label: "boş metin", main: 'int main() {\n    char *b = kopyala("");\n    printf("[%s]\\n", b);\n    free(b);\n    return 0;\n}', expect: "[]" },
        { label: "uzun metin", main: 'int main() {\n    char *b = kopyala("pointer");\n    printf("%s\\n", b);\n    free(b);\n    return 0;\n}', expect: "pointer" },
      ],
      must: [{ re: "malloc", desc: "`malloc` ile yer ayırmalısın" }],
      hint: "`char *k = (char *)malloc(strlen(s) + 1); strcpy(k, s); return k;`",
      solution: `${IO_LIB}\nchar *kopyala(char *s) {\n    char *k = (char *)malloc(strlen(s) + 1);\n    strcpy(k, s);\n    return k;\n}\n`,
    },
    {
      id: "kod-genislet",
      kind: "code",
      title: "Diziyi genişlet (realloc mantığı)",
      task: [
        "`int *genislet(int *a, int n)` fonksiyonunu yaz: `n` elemanlı dizinin yerine **2n elemanlı yeni bir dizi** ayırsın, eski elemanları kopyalasın, **eski diziyi `free` etsin** ve yeni dizinin adresini döndürsün.",
        "Sızıntı olmamalı: eski blok serbest bırakılmazsa sınama başarısız olur.",
      ],
      starter: `${IO_LIB}\nint *genislet(int *a, int n) {\n    // buraya yaz\n    return a;\n}\n`,
      tests: [
        { label: "2 → 4 eleman", main: 'int main() {\n    int *a = (int *)malloc(2 * sizeof(int));\n    a[0] = 1;\n    a[1] = 2;\n    a = genislet(a, 2);\n    a[2] = 3;\n    a[3] = 4;\n    printf("%d %d %d %d\\n", a[0], a[1], a[2], a[3]);\n    free(a);\n    return 0;\n}', expect: "1 2 3 4" },
        { label: "1 → 2 eleman", main: 'int main() {\n    int *a = (int *)malloc(sizeof(int));\n    a[0] = 9;\n    a = genislet(a, 1);\n    a[1] = 8;\n    printf("%d %d\\n", a[0], a[1]);\n    free(a);\n    return 0;\n}', expect: "9 8" },
      ],
      must: [
        { re: "malloc", desc: "`malloc` ile yeni blok ayırmalısın" },
        { re: "free\\s*\\(", desc: "eski bloğu `free` etmelisin" },
      ],
      hint: "Yeni `b = malloc(2 * n * sizeof(int))`; döngüyle `b[i] = a[i]`; `free(a); return b;`",
      solution: `${IO_LIB}\nint *genislet(int *a, int n) {\n    int *b = (int *)malloc(2 * n * sizeof(int));\n    for (int i = 0; i < n; i++) {\n        b[i] = a[i];\n    }\n    free(a);\n    return b;\n}\n`,
    },
  ],

  6: [
    {
      id: "kod-basa-ekle",
      kind: "code",
      title: "Listenin başına ekle",
      task: [
        "`void basaEkle(struct Node **head, int v)` fonksiyonunu yaz: `v` değerli yeni bir düğümü `malloc` ile oluşturup listenin **başına** eklesin.",
        "`head`, listenin baş pointer'ının **adresidir** (`int **` mantığı): fonksiyon baş pointer'ın kendisini değiştirebilmeli.",
      ],
      starter: `${IO_LIB}\n${NODE}void basaEkle(struct Node **head, int v) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "1, 2, 3 ekle", main: 'int main() {\n    struct Node *h = NULL;\n    basaEkle(&h, 1);\n    basaEkle(&h, 2);\n    basaEkle(&h, 3);\n    struct Node *c = h;\n    while (c != NULL) {\n        printf("%d ", c->val);\n        c = c->next;\n    }\n    printf("\\n");\n    while (h != NULL) {\n        struct Node *t = h->next;\n        free(h);\n        h = t;\n    }\n    return 0;\n}', expect: "3 2 1" },
        { label: "tek düğüm", main: 'int main() {\n    struct Node *h = NULL;\n    basaEkle(&h, 7);\n    printf("%d %d\\n", h->val, h->next == NULL);\n    free(h);\n    return 0;\n}', expect: "7 1" },
      ],
      must: [{ re: "malloc", desc: "düğümü `malloc` ile ayırmalısın" }],
      hint: "`struct Node *n = malloc(sizeof(struct Node)); n->val = v; n->next = *head; *head = n;`",
      solution: `${IO_LIB}\n${NODE}void basaEkle(struct Node **head, int v) {\n    struct Node *n = (struct Node *)malloc(sizeof(struct Node));\n    n->val = v;\n    n->next = *head;\n    *head = n;\n}\n`,
    },
    {
      id: "kod-say",
      kind: "code",
      title: "Düğümleri say",
      task: ["`int say(struct Node *head)` fonksiyonunu yaz: listedeki düğüm sayısını döndürsün (boş liste için 0)."],
      starter: `${IO_LIB}\n${NODE}int say(struct Node *head) {\n    // buraya yaz\n    return 0;\n}\n`,
      tests: [
        { label: "3 düğümlü liste", main: 'int main() {\n    struct Node *a = (struct Node *)malloc(sizeof(struct Node));\n    struct Node *b = (struct Node *)malloc(sizeof(struct Node));\n    struct Node *c = (struct Node *)malloc(sizeof(struct Node));\n    a->next = b;\n    b->next = c;\n    c->next = NULL;\n    printf("%d\\n", say(a));\n    free(a);\n    free(b);\n    free(c);\n    return 0;\n}', expect: "3" },
        { label: "boş liste", main: 'int main() {\n    printf("%d\\n", say(NULL));\n    return 0;\n}', expect: "0" },
      ],
      hint: "`int n = 0; while (head != NULL) { n++; head = head->next; } return n;`",
      solution: `${IO_LIB}\n${NODE}int say(struct Node *head) {\n    int n = 0;\n    while (head != NULL) {\n        n++;\n        head = head->next;\n    }\n    return n;\n}\n`,
    },
    {
      id: "kod-listeyi-sil",
      kind: "code",
      title: "Listeyi serbest bırak",
      task: [
        "`void listeyiSil(struct Node *head)` fonksiyonunu yaz: listedeki **her düğümü `free` etsin**.",
        "Dikkat: bir düğümü free ettikten sonra onun `next`'ini okuyamazsın. Önce `next`'i bir değişkene sakla!",
      ],
      starter: `${IO_LIB}\n${NODE}void listeyiSil(struct Node *head) {\n    // buraya yaz\n}\n`,
      tests: [
        { label: "3 düğüm", main: 'int main() {\n    struct Node *a = (struct Node *)malloc(sizeof(struct Node));\n    struct Node *b = (struct Node *)malloc(sizeof(struct Node));\n    struct Node *c = (struct Node *)malloc(sizeof(struct Node));\n    a->next = b;\n    b->next = c;\n    c->next = NULL;\n    listeyiSil(a);\n    printf("tamam\\n");\n    return 0;\n}', expect: "tamam" },
        { label: "boş liste", main: 'int main() {\n    listeyiSil(NULL);\n    printf("tamam\\n");\n    return 0;\n}', expect: "tamam" },
      ],
      must: [{ re: "free\\s*\\(", desc: "düğümleri `free` etmelisin" }],
      hint: "`while (head != NULL) { struct Node *t = head->next; free(head); head = t; }`",
      solution: `${IO_LIB}\n${NODE}void listeyiSil(struct Node *head) {\n    while (head != NULL) {\n        struct Node *t = head->next;\n        free(head);\n        head = t;\n    }\n}\n`,
    },
  ],
};
