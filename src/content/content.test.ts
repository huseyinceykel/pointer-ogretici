import { describe, expect, it } from "vitest";
import { MODULES, allExercises } from "./index";
import { MISCONCEPTIONS } from "./misconceptions";
import { checkCode, checkIntegration, resolveExercise } from "@/lib/exercise";
import { runProgram } from "@/lib/c";

describe("içerik doğrulaması", () => {
  it("alıştırma kimlikleri benzersiz", () => {
    const ids = allExercises().map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const ex of allExercises()) {
    it(`alıştırma ${ex.id}: tam olarak bir doğru şık ve çalışan kod`, () => {
      const r = resolveExercise(ex);
      expect(r.correct, `${ex.id}: yorumlayıcının sonucu "${r.truth}" ile eşleşen şık yok`).toBeGreaterThanOrEqual(0);
      const texts = ex.choices.map((c) => c.text);
      expect(new Set(texts).size, "şıklar benzersiz olmalı").toBe(texts.length);
      // yanlış şıkların açıklaması olmalı
      ex.choices.forEach((c, i) => {
        if (i !== r.correct) expect(c.why || c.mis, `${ex.id}: "${c.text}" şıkkının açıklaması yok`).toBeTruthy();
      });
      expect(ex.hint.length).toBeGreaterThan(5);
      expect(ex.explain.length).toBeGreaterThan(10);
    });
  }

  for (const m of MODULES) {
    for (const s of m.steps) {
      if (s.kind === "demo" || s.kind === "example" || s.kind === "problem") {
        const code = s.kind === "problem" ? s.code : s.code;
        if (!code) continue;
        it(`modül ${m.n} adım ${s.id}: kod çalışır`, () => {
          const r = runProgram(code, { watch: s.kind === "problem" ? undefined : s.watch });
          expect(r.snapshots.length).toBeGreaterThan(1);
          expect(r.error?.kind === "syntax" || r.error?.kind === "unsupported", r.error?.message).toBeFalsy();
        });
      }
      if (s.kind === "code") {
        it(`modül ${m.n} kodlama ${s.id}: çözüm tüm sınamaları geçer, başlangıç iskeleti geçmez`, () => {
          const good = checkCode(s, s.solution);
          expect(good.rules, "çözüm kuralları ihlal ediyor").toEqual([]);
          expect(good.tests.filter((t) => !t.ok), "çözüm sınamalarda başarısız").toEqual([]);
          expect(checkCode(s, s.starter).ok).toBe(false);
          expect(s.tests.length).toBeGreaterThanOrEqual(1);
        });
      }
      if (s.kind === "integrate") {
        it(`modül ${m.n} bütünleştirme: çözüm geçer, başlangıç kodu geçmez`, () => {
          expect(checkIntegration(s.solution, s.expectOut, s.must).messages).toEqual([]);
          expect(checkIntegration(s.starter, s.expectOut, s.must).ok).toBe(false);
        });
      }
    }
  }

  it("kavram yanılgısı karşı örnekleri çalışır", () => {
    for (const mis of MISCONCEPTIONS) {
      const r = runProgram(mis.code);
      expect(r.error?.kind === "syntax", `${mis.id}: ${r.error?.message}`).toBeFalsy();
    }
  });
});
