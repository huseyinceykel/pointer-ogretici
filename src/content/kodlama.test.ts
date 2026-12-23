import { describe, expect, it } from "vitest";
import { CODE_TASKS } from "./kodlama";
import { checkCode } from "@/lib/exercise";

const all = Object.values(CODE_TASKS).flat();
const task = (id: string) => all.find((t) => t.id === id)!;

const IO = "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n";
const NODE = "struct Node {\n    int val;\n    struct Node *next;\n};\n\n";

// Yanlış/hileli çözümler: hiçbiri sınamayı geçmemeli.
const MUTANTS: [string, string, string][] = [
  ["kod-bayt", "sabit değer döndürme", `${IO}int toplamBayt() { return 13; }`],
  ["kod-ayni-yer", "değerleri karşılaştırma", `${IO}int ayniYerMi(int *a, int *b) { return *a == *b; }`],
  ["kod-ikiye-katla", "kopya üzerinde çalışma", `${IO}void ikiyeKatla(int *p) { int v = *p; v = v * 2; }`],
  ["kod-buyuk", "değeri döndürmeye çalışma / yanlış taraf", `${IO}int *buyuk(int *a, int *b) { return *a > *b ? b : a; }`],
  ["kod-guvenli", "NULL kontrolü yok", `${IO}void guvenliSifirla(int *p) { *p = 0; }`],
  ["kod-topla", "indeksleme kullanma", `${IO}int topla(int *a, int n) { int s = 0; for (int i = 0; i < n; i++) s += a[i]; return s; }`],
  ["kod-topla", "yalnızca ilk elemanı toplama", `${IO}int topla(int *a, int n) { int s = 0; for (int i = 0; i < n; i++) s += *a; return s; }`],
  ["kod-ters", "ters çevirmeden bırakma", `${IO}void tersCevir(int *a, int n) { }`],
  ["kod-uzunluk", "strlen kullanma", `${IO}int uzunluk(char *s) { return strlen(s); }`],
  ["kod-uzunluk", "bir eksik sayma", `${IO}int uzunluk(char *s) { int n = 0; while (*(s + 1) != 0) { n++; s++; } return n; }`],
  ["kod-minmax", "yalnızca ilk elemana bakma", `${IO}void minMax(int *a, int n, int *min, int *max) { *min = a[0]; *max = a[0]; }`],
  ["kod-bol", "kalanı yazmama", `${IO}int bol(int a, int b, int *kalan) { return a / b; }`],
  ["kod-takas-ref", "referans yerine değer", `${IO}void takas(int a, int b) { int t = a; a = b; b = t; }`],
  ["kod-dizi-olustur", "yerel dizi döndürme (dangling)", `${IO}int *diziOlustur(int n) { int a[8]; for (int i = 0; i < n; i++) a[i] = i + 1; return a; }`],
  ["kod-dizi-olustur", "malloc yok (sabit boyutlu yerel)", `${IO}int *diziOlustur(int n) { return NULL; }`],
  ["kod-kopyala", "kopyalamadan aynı adresi döndürme", `${IO}char *kopyala(char *s) { return s; }`],
  ["kod-kopyala", "NUL için yer ayırmama", `${IO}char *kopyala(char *s) { char *k = (char *)malloc(strlen(s)); strcpy(k, s); return k; }`],
  ["kod-genislet", "eski bloğu free etmeme (sızıntı)", `${IO}int *genislet(int *a, int n) { int *b = (int *)malloc(2 * n * sizeof(int)); for (int i = 0; i < n; i++) b[i] = a[i]; return b; }`],
  ["kod-genislet", "yeni blok ayırmama (taşma)", `${IO}int *genislet(int *a, int n) { return a; }`],
  ["kod-basa-ekle", "başa değil sona ekleme gibi kopuk bağ", `${IO}${NODE}void basaEkle(struct Node **head, int v) { struct Node *n = (struct Node *)malloc(sizeof(struct Node)); n->val = v; n->next = NULL; *head = n; }`],
  ["kod-say", "her zaman 1", `${IO}${NODE}int say(struct Node *head) { return 1; }`],
  ["kod-listeyi-sil", "hiç free etmeme (sızıntı)", `${IO}${NODE}void listeyiSil(struct Node *head) { }`],
  ["kod-listeyi-sil", "free sonrası next okuma (dangling)", `${IO}${NODE}void listeyiSil(struct Node *head) { while (head != NULL) { free(head); head = head->next; } }`],
];

describe("kodlama görevleri: hatalı çözümler yakalanır", () => {
  for (const [id, why, code] of MUTANTS) {
    it(`${id}: ${why}`, () => {
      expect(checkCode(task(id), code).ok).toBe(false);
    });
  }

  it("her görev için en az bir hatalı çözüm örneği var", () => {
    const covered = new Set(MUTANTS.map((m) => m[0]));
    expect(all.filter((t) => !covered.has(t.id)).map((t) => t.id)).toEqual([]);
  });

  it("gizli sınamalar var (görev başına en az 2 sınama), tek sınamalı görevlerde kural zorunlu", () => {
    for (const t of all) {
      if (t.tests.length < 2) expect((t.must?.length ?? 0) + (t.forbid?.length ?? 0), `${t.id}: tek sınama kural olmadan hileye açık`).toBeGreaterThan(0);
    }
  });
});
