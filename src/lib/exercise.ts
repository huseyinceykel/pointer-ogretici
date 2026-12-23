import { runProgram, type RunResult, type Snapshot } from "@/lib/c";
import type { Exercise, OutcomeKey } from "@/content/types";

export interface Resolved {
  /** doğru şıkkın indeksi */
  correct: number;
  /** öğrenciye gösterilecek kod (fill için ___ içerir) */
  shownCode: string;
  /** yanıttan sonra yeniden oynatılacak kod */
  replayCode: string;
  replayStep: number | "end";
  watch: string[];
  /** kodda işaretlenecek satır (trace) */
  markLine?: number;
  /** hesaplanan gerçek sonuç (açıklama/test için) */
  truth: string;
  /** geri bildirimde gösterilecek bellek anı */
  snap?: Snapshot;
}

const norm = (s: string) =>
  s
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");

export function outcomeOf(r: RunResult): OutcomeKey {
  if (r.error) {
    const c = r.error.code;
    if (c === "null" || c === "wild" || c === "oob" || c === "dangling-heap" || c === "dangling-stack" || c === "double-free" || c === "div0") return c;
    throw new Error(`Beklenmeyen hata: ${r.error.message}`);
  }
  return r.leaks > 0 ? "leak" : "ok";
}

export function resolveExercise(ex: Exercise): Resolved {
  switch (ex.type) {
    case "trace": {
      const r = runProgram(ex.code, { watch: [ex.expr] });
      if (r.snapshots.length === 0) throw new Error(`${ex.id}: kod çalışmadı: ${r.error?.message}`);
      let n = 0;
      let idx = -1;
      for (let i = 0; i < r.snapshots.length; i++) {
        const s = r.snapshots[i];
        if (s.line === ex.at.line && s.kind !== "error") {
          n++;
          if (n === (ex.at.nth ?? 1)) {
            idx = i;
            break;
          }
        }
      }
      if (idx < 0) throw new Error(`${ex.id}: satır ${ex.at.line} bulunamadı`);
      const truth = r.snapshots[idx].watch?.[ex.expr]?.text ?? "";
      const correct = ex.choices.findIndex((c) => c.text === truth);
      return { correct, shownCode: ex.code, replayCode: ex.code, replayStep: idx, watch: [ex.expr], markLine: ex.at.line, truth, snap: r.snapshots[idx] };
    }
    case "output": {
      const r = runProgram(ex.code);
      if (!r.ok) throw new Error(`${ex.id}: program hata verdi: ${r.error?.message}`);
      const truth = norm(r.stdout);
      const correct = ex.choices.findIndex((c) => norm(c.text) === truth);
      return { correct, shownCode: ex.code, replayCode: ex.code, replayStep: "end", watch: [], truth, snap: r.snapshots.at(-1) };
    }
    case "bug": {
      const r = runProgram(ex.code);
      const key = outcomeOf(r);
      const correct = ex.choices.findIndex((c) => c.key === key);
      return { correct, shownCode: ex.code, replayCode: ex.code, replayStep: "end", watch: [], truth: key, snap: r.snapshots.at(-1) };
    }
    case "fill": {
      const hits: number[] = [];
      ex.choices.forEach((c, i) => {
        const r = runProgram(ex.code.replace("___", c.text));
        if (r.ok && norm(r.stdout) === norm(ex.expectedOut)) hits.push(i);
      });
      const correct = hits.length === 1 ? hits[0] : -1;
      const code = correct >= 0 ? ex.code.replace("___", ex.choices[correct].text) : ex.code;
      const rr = correct >= 0 ? runProgram(code) : null;
      return { correct, shownCode: ex.code, replayCode: code, replayStep: "end", watch: [], truth: ex.expectedOut, snap: rr?.snapshots.at(-1) };
    }
  }
}

/** Bütünleştirme görevini denetler */
export function checkIntegration(
  src: string,
  expectOut: string,
  must: { re: string; desc: string }[] = [],
): { ok: boolean; messages: string[]; result: RunResult } {
  const result = runProgram(src);
  const messages: string[] = [];
  if (!result.ok) messages.push(`Program çalışırken hata verdi: ${result.error?.message}`);
  else if (norm(result.stdout) !== norm(expectOut)) messages.push(`Ekran çıktısı beklenenle aynı değil. Beklenen: "${expectOut}" — Senin çıktın: "${norm(result.stdout)}"`);
  const bare = stripComments(src);
  for (const m of must) if (!new RegExp(m.re).test(bare)) messages.push(`Kodda şu eksik: ${m.desc}`);
  if (result.ok && result.leaks > 0) messages.push("Bellek sızıntısı var: ayırdığın bloğu free/delete ile serbest bırakmalısın.");
  return { ok: messages.length === 0, messages, result };
}

// ---------------- Kodlama görevleri ----------------
export interface CodeTestResult {
  label: string;
  ok: boolean;
  expect: string;
  got: string;
  /** çalışma hatası (varsa) ve hatanın öğrencinin kodunda olup olmadığı */
  error?: { message: string; line: number; inStudent: boolean };
  leak?: boolean;
}

export interface CodeCheck {
  ok: boolean;
  /** kural (must/forbid) ihlalleri */
  rules: string[];
  tests: CodeTestResult[];
  /** görselleştirilecek tam program (ilk başarısız sınama, yoksa ilki) */
  showCode: string;
  studentLines: number;
}

function stripComments(src: string) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

type CodeSpec = Pick<Extract<import("@/content/types").Step, { kind: "code" }>, "tests" | "must" | "forbid">;

export function checkCode(spec: CodeSpec, student: string): CodeCheck {
  const code = student.replace(/\s+$/, "");
  const studentLines = code.split("\n").length;
  const bare = stripComments(code);
  const rules: string[] = [];
  for (const m of spec.must ?? []) if (!new RegExp(m.re).test(bare)) rules.push(`Kodda şu eksik: ${m.desc}`);
  for (const f of spec.forbid ?? []) if (new RegExp(f.re).test(bare)) rules.push(`Kullanmaman gereken bir şey var: ${f.desc}`);

  const tests: CodeTestResult[] = spec.tests.map((t) => {
    const r = runProgram(`${code}\n\n${t.main}`);
    const got = norm(r.stdout);
    const res: CodeTestResult = { label: t.label, ok: false, expect: norm(t.expect), got };
    if (r.error) res.error = { message: r.error.message, line: r.error.line, inStudent: r.error.line <= studentLines };
    else if (r.leaks > 0) res.leak = true;
    res.ok = !r.error && !res.leak && got === res.expect;
    return res;
  });
  const firstBad = tests.findIndex((t) => !t.ok);
  const showIdx = firstBad >= 0 ? firstBad : 0;
  return {
    ok: rules.length === 0 && tests.every((t) => t.ok),
    rules,
    tests,
    showCode: `${code}\n\n${spec.tests[showIdx].main}`,
    studentLines,
  };
}
