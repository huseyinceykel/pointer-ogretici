import { describe, expect, it } from "vitest";
import { MODULES } from "./index";
import { MISCONCEPTIONS } from "./misconceptions";
import type { Step } from "./types";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

describe("pedagojik denetim", () => {
  it("alıştırma kodu, aynı modüldeki gösterim/problem/örnek koduyla aynı olmamalı (cevap önceden görünmesin)", () => {
    const dups: string[] = [];
    for (const m of MODULES) {
      const shown = new Set<string>();
      for (const s of m.steps) {
        if ((s.kind === "demo" || s.kind === "example") && s.code) shown.add(norm(s.code));
        if (s.kind === "problem" && s.code) shown.add(norm(s.code));
      }
      for (const s of m.steps) {
        if (s.kind === "exercise" && "code" in s.ex && shown.has(norm(s.ex.code))) dups.push(`${s.ex.id}`);
      }
    }
    expect(dups).toEqual([]);
  });

  it("her alıştırmada en az 4 şık var (3 kademeli geri bildirim sonuna kadar işleyebilsin)", () => {
    const few: string[] = [];
    for (const m of MODULES)
      for (const s of m.steps) if (s.kind === "exercise" && s.ex.choices.length < 4) few.push(`${s.ex.id} (${s.ex.choices.length})`);
    expect(few).toEqual([]);
  });

  it("her kavram yanılgısı en az 3 alıştırmada teşhis ediliyor", () => {
    const count: Record<string, number> = {};
    for (const m of MODULES)
      for (const s of m.steps)
        if (s.kind === "exercise") {
          const tags = new Set(s.ex.choices.map((c) => c.mis).filter(Boolean));
          tags.forEach((t) => (count[t as string] = (count[t as string] ?? 0) + 1));
        }
    const low = MISCONCEPTIONS.filter((x) => (count[x.id] ?? 0) < 3).map((x) => `${x.id}=${count[x.id] ?? 0}`);
    expect(low).toEqual([]);
  });

  it("her modülde en az bir çözümlü örnek, bir kodlama görevi ve bir bütünleştirme var", () => {
    const missing: string[] = [];
    for (const m of MODULES) {
      const kinds = new Set(m.steps.map((s: Step) => s.kind));
      if (!kinds.has("example")) missing.push(`modül ${m.n}: example`);
      if (!kinds.has("code")) missing.push(`modül ${m.n}: code`);
      if (!kinds.has("integrate")) missing.push(`modül ${m.n}: integrate`);
    }
    expect(missing).toEqual([]);
  });
});
