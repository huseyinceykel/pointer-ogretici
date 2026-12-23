import { describe, expect, it } from "vitest";
import { MODULES } from "./index";
import { OBJECTIVE_MAP } from "./objectives";

const measured = (m: (typeof MODULES)[number]) => m.steps.filter((s) => s.kind === "exercise" || s.kind === "code" || s.kind === "integrate");

describe("öğrenme çıktısı eşlemesi", () => {
  it("her alıştırma, kodlama görevi ve bütünleştirme en az bir çıktıyla eşlenmiş", () => {
    const missing = MODULES.flatMap((m) => measured(m).filter((s) => !OBJECTIVE_MAP[`${m.n}:${s.id}`]?.length).map((s) => `${m.n}:${s.id}`));
    expect(missing).toEqual([]);
  });
  it("eşlemedeki her anahtar gerçek bir adımı gösterir ve çıktı numarası geçerlidir", () => {
    const real = new Set(MODULES.flatMap((m) => measured(m).map((s) => `${m.n}:${s.id}`)));
    const bad: string[] = [];
    for (const [k, objs] of Object.entries(OBJECTIVE_MAP)) {
      if (!real.has(k)) bad.push(`${k}: adım yok`);
      const n = Number(k.split(":")[0]);
      const m = MODULES.find((x) => x.n === n)!;
      for (const o of objs) {
        const [mm, i] = o.split(".").map(Number);
        if (mm !== n || i < 1 || i > m.objectives.length) bad.push(`${k}: ${o} geçersiz`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("her öğrenme çıktısı en az bir alıştırma VE bir uygulama (kodlama/bütünleştirme) ile ölçülür", () => {
    const weak: string[] = [];
    for (const m of MODULES) m.objectives.forEach((_, i) => {
      const code = `${m.n}.${i + 1}`;
      const steps = measured(m).filter((s) => OBJECTIVE_MAP[`${m.n}:${s.id}`]?.includes(code));
      if (!steps.some((s) => s.kind === "exercise")) weak.push(`${code}: alıştırma yok`);
      if (!steps.some((s) => s.kind === "code" || s.kind === "integrate")) weak.push(`${code}: kodlama/bütünleştirme yok`);
    });
    expect(weak).toEqual([]);
  });
});
