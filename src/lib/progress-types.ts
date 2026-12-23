export interface ProgressItem {
  /** adım tamamlandı / alıştırma doğru çözüldü */
  done?: boolean;
  /** toplam deneme sayısı (alıştırma) */
  attempts?: number;
  /** ilk denemede doğru mu */
  firstTry?: boolean;
  /** yanlış yapılan kavram yanılgıları ve sayıları */
  mis?: Record<string, number>;
  /** tekrar modunda doğru çözülme sayısı */
  rv?: number;
  /** ölçek/test sonuçları gibi serbest sayısal veri (anahtar: sayı) */
  data?: Record<string, number>;
  /** son güncelleme (ms) */
  at: number;
}

export type ProgressMap = Record<string, ProgressItem>;

export const KEY_RE = /^[set]:[a-z0-9_-]+(:[a-z0-9_-]+)?$/;

export function mergeItem(a: ProgressItem | undefined, b: ProgressItem | undefined): ProgressItem | undefined {
  if (!a) return b;
  if (!b) return a;
  const newer = a.at >= b.at ? a : b;
  const older = newer === a ? b : a;
  const mis: Record<string, number> = { ...(older.mis ?? {}) };
  for (const [k, v] of Object.entries(newer.mis ?? {})) mis[k] = Math.max(mis[k] ?? 0, v);
  return {
    done: a.done || b.done || undefined,
    attempts: Math.max(a.attempts ?? 0, b.attempts ?? 0) || undefined,
    firstTry: newer.firstTry ?? older.firstTry,
    mis: Object.keys(mis).length ? mis : undefined,
    rv: Math.max(a.rv ?? 0, b.rv ?? 0) || undefined,
    data: newer.data ?? older.data,
    at: Math.max(a.at, b.at),
  };
}

export function mergeMaps(a: ProgressMap, b: ProgressMap): ProgressMap {
  const out: ProgressMap = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const m = mergeItem(out[k], v);
    if (m) out[k] = m;
  }
  return out;
}
