// İçerik veri modeli. Rapordaki Merrill akışı: problem → harekete geçirme → gösterim → uygulama → bütünleştirme

export type MisId = "m-star" | "m-auto" | "m-copy" | "m-plus1" | "m-array" | "m-param" | "m-free";

export interface Misconception {
  id: MisId;
  module: number;
  wrong: string; // yanlış inanç
  right: string; // doğrusu
  /** karşı örnek kodu (Atölye'de açılır) */
  code: string;
  explain: string;
}

/** Yorumlayıcı sonucuna göre doğru şık anahtarı (bug alıştırması) */
export type OutcomeKey = "ok" | "leak" | "null" | "wild" | "oob" | "dangling-heap" | "dangling-stack" | "double-free" | "div0";

export interface Choice {
  text: string;
  /** bu şıkkı seçen öğrencinin sahip olabileceği kavram yanılgısı */
  mis?: MisId;
  /** bu şıkka özel açıklama (yoksa kavram yanılgısı açıklaması kullanılır) */
  why?: string;
  /** bug alıştırmasında sonuç anahtarı */
  key?: OutcomeKey;
}

interface ExBase {
  id: string;
  prompt: string;
  hint: string;
  explain: string;
  /** vurgulanacak değişken/hücre etiketleri (geri bildirimde bellek tablosunda) */
  highlight?: string[];
}

export type Exercise = ExBase &
  (
    | {
        type: "trace";
        code: string;
        /** state: bu satır çalışmadan HEMEN ÖNCEKİ durum (nth: kaçıncı kez bu satıra gelinişi, 1 tabanlı) */
        at: { line: number; nth?: number };
        expr: string;
        choices: Choice[];
      }
    | { type: "output"; code: string; choices: Choice[] }
    | { type: "bug"; code: string; choices: Choice[] }
    | { type: "fill"; code: string; expectedOut: string; choices: Choice[] }
  );

export interface Rule {
  re: string;
  desc: string;
}

/** Öğrencinin yazdığı kodun ardına eklenen sınama programı (main) ve beklenen çıktı */
export interface CodeTest {
  label: string;
  main: string;
  expect: string;
}

export type Phase = "problem" | "activation" | "demonstration" | "application" | "integration";

export type Step =
  | { id: string; kind: "problem"; title: string; body: string[]; code?: string }
  | { id: string; kind: "concept"; title: string; body: string[] }
  | { id: string; kind: "demo"; title: string; body?: string[]; code: string; watch?: string[]; notes?: { line: number; text: string }[] }
  | { id: string; kind: "example"; title: string; body: string[]; code: string; watch?: string[] }
  | { id: string; kind: "exercise"; ex: Exercise; phase?: Phase }
  | {
      id: string;
      kind: "code";
      title: string;
      task: string[];
      /** öğrencinin düzenlediği metin (başlık dosyaları, struct tanımı ve boş fonksiyon iskeleti) */
      starter: string;
      /** ilki öğrenciye gösterilir, kalanı gizlidir (sabit çıktıyı yazdırmayı önlemek için) */
      tests: CodeTest[];
      must?: Rule[];
      forbid?: Rule[];
      hint: string;
      solution: string;
    }
  | {
      id: string;
      kind: "integrate";
      title: string;
      task: string[];
      starter: string;
      /** yazılan kodun üretmesi gereken ekran çıktısı */
      expectOut: string;
      /** kaynakta bulunması gereken kalıplar (açıklamalı) */
      must?: { re: string; desc: string }[];
      hint: string;
      solution: string;
    };

export interface Module {
  n: number;
  slug: string;
  title: string;
  short: string;
  /** rapordaki öğretim hedefi başlığı */
  goal: string;
  objectives: string[];
  /** isteğe bağlı (köprü) modül */
  optional?: boolean;
  steps: Step[];
}
