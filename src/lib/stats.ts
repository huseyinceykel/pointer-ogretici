import { MODULES, allExercises } from "@/content";
import type { Exercise } from "@/content/types";
import type { Module, Step } from "@/content/types";
import type { ProgressMap } from "./progress-types";

export function stepDone(p: ProgressMap, slug: string, s: Step): boolean {
  return s.kind === "exercise" ? !!p[`e:${s.ex.id}`]?.done : !!p[`s:${slug}:${s.id}`]?.done;
}

const PHASE: Record<string, string> = {
  problem: "Problem",
  concept: "Kavram",
  demo: "Gösterim",
  example: "Çözümlü örnek",
  code: "Kodlama",
  integrate: "Bütünleştirme",
};

export function stepLabel(s: Step): string {
  if (s.kind === "exercise") return `${s.phase === "activation" ? "Isınma" : "Alıştırma"}: ${s.ex.prompt.replace(/[`*]/g, "").slice(0, 60)}`;
  return s.title.startsWith(PHASE[s.kind]) ? s.title : `${PHASE[s.kind]}: ${s.title}`;
}

export function moduleStats(p: ProgressMap, m: Module) {
  const total = m.steps.length;
  const done = m.steps.filter((s) => stepDone(p, m.slug, s)).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function overallStats(p: ProgressMap) {
  let total = 0;
  let done = 0;
  for (const m of MODULES.filter((x) => !x.optional)) {
    const s = moduleStats(p, m);
    total += s.total;
    done += s.done;
  }
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** İlk tamamlanmamış adımı olan modülü bulur (devam et düğmesi için). */
export function resumePoint(p: ProgressMap): { slug: string; stepId: string; started: boolean } | null {
  let any = false;
  for (const m of MODULES) {
    for (const s of m.steps) {
      if (stepDone(p, m.slug, s)) any = true;
      else return { slug: m.slug, stepId: s.id, started: any };
    }
  }
  return null;
}

/** Yanlış yapılan kavram yanılgıları (sayıya göre). */
export function misconceptionTally(p: ProgressMap): [string, number][] {
  const t: Record<string, number> = {};
  for (const [k, v] of Object.entries(p)) {
    if (!k.startsWith("e:") || !v.mis) continue;
    if ((v.rv ?? 0) >= 2) continue; // tekrar modunda iki kez doğru çözülen konu artık sorun sayılmaz
    for (const [mid, n] of Object.entries(v.mis)) t[mid] = (t[mid] ?? 0) + n;
  }
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
}

/** Tekrar kuyruğu: hata yapılanlar (yanılgı etiketliler önce), sonra ilk denemede çözülemeyenler; en fazla 2 kez doğru tekrarlananlar çıkar. */
export function reviewQueue(p: ProgressMap, onlyMis?: string): Exercise[] {
  const scored: [Exercise, number][] = [];
  for (const ex of allExercises()) {
    const it = p[`e:${ex.id}`];
    if (!it) continue;
    if ((it.rv ?? 0) >= 2) continue;
    const misCount = Object.values(it.mis ?? {}).reduce((a, b) => a + b, 0);
    if (onlyMis && !(it.mis && it.mis[onlyMis]) && !ex.choices.some((c) => c.mis === onlyMis)) continue;
    const weak = misCount > 0 || it.firstTry === false || !it.done;
    if (!weak && !onlyMis) continue;
    // büyük puan = önce çalış: yanılgı + deneme sayısı, daha önce tekrarlananlar geriye
    scored.push([ex, misCount * 3 + (it.attempts ?? 0) - (it.rv ?? 0) * 2 + (onlyMis ? 5 : 0) + (1 - Math.min(1, (Date.now() - it.at) / 864e5 / 14)) * -1]);
  }
  return scored.sort((a, b) => b[1] - a[1]).map(([e]) => e);
}

/** Karışık tekrar: tüm havuzdan, günün tohumuna göre n soru. */
export function mixedReview(n = 5): Exercise[] {
  const all = allExercises();
  let seed = Math.floor(Date.now() / 864e5) || 1;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const a = all.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
