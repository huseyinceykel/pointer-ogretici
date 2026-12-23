import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "./share";
import { allExercises } from "@/content";
import { mixedReview, reviewQueue } from "./stats";

describe("paylaşım bağlantısı", () => {
  it("Türkçe karakterli kod gidiş-dönüş", () => {
    const code = '#include <stdio.h>\nint main() { printf("Merhaba dünya ğüşiöç\\n"); return 0; }';
    const hash = "#k=" + encodeShare(code, ["x", "*p"]);
    expect(decodeShare(hash)).toEqual({ code, watch: ["x", "*p"] });
  });
  it("bozuk veya fazla büyük bağlantı reddedilir", () => {
    expect(decodeShare("#k=@@@")).toBeNull();
    expect(decodeShare("#k=" + "A".repeat(50_000))).toBeNull();
    expect(decodeShare("#baska")).toBeNull();
  });
});

describe("ön/son test formları", () => {
  const FORM_A = ["m1-e4", "m2-e1", "m2-e3", "m3-e2", "m3-e5", "m4-e1", "m5-e1", "m6-e2"];
  const FORM_B = ["m1-e5", "m2-e6", "m2-e12", "m3-e4", "m3-e6", "m4-e5", "m5-e2", "m6-e5"];
  it("tüm soru kimlikleri var ve formlar kesişmiyor", () => {
    const ids = new Set(allExercises().map((e) => e.id));
    for (const id of [...FORM_A, ...FORM_B]) expect(ids.has(id), id).toBe(true);
    expect(FORM_A.filter((x) => FORM_B.includes(x))).toEqual([]);
  });
});

describe("tekrar kuyruğu", () => {
  const now = Date.now();
  it("yanlış yapılanlar kuyrukta, ustalaşılanlar yok", () => {
    const p = {
      "e:m2-e4": { done: true, attempts: 3, firstTry: false, mis: { "m-copy": 2 }, at: now },
      "e:m2-e1": { done: true, attempts: 1, firstTry: true, at: now },
      "e:m2-e3": { done: true, attempts: 2, firstTry: false, mis: { "m-star": 1 }, rv: 2, at: now },
    };
    const ids = reviewQueue(p).map((e) => e.id);
    expect(ids).toContain("m2-e4");
    expect(ids).not.toContain("m2-e1");
    expect(ids).not.toContain("m2-e3");
  });
  it("karışık tekrar istenen sayıda ve benzersiz", () => {
    const q = mixedReview(5);
    expect(q.length).toBe(5);
    expect(new Set(q.map((e) => e.id)).size).toBe(5);
  });
});
