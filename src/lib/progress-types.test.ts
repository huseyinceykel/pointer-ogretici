import { describe, expect, it } from "vitest";
import { KEY_RE, mergeItem, mergeMaps } from "./progress-types";

describe("ilerleme birleştirme", () => {
  it("tamamlanma bilgisi asla geri alınmaz", () => {
    const a = { done: true, attempts: 1, at: 100 };
    const b = { attempts: 3, at: 200 };
    const m = mergeItem(a, b)!;
    expect(m.done).toBe(true);
    expect(m.attempts).toBe(3);
    expect(m.at).toBe(200);
  });
  it("yanılgı sayaçları iki cihazdan büyük olanı alır", () => {
    const m = mergeItem({ mis: { "m-copy": 2 }, at: 1 }, { mis: { "m-copy": 1, "m-free": 1 }, at: 2 })!;
    expect(m.mis).toEqual({ "m-copy": 2, "m-free": 1 });
  });
  it("harita birleştirme eksik anahtarları tamamlar", () => {
    const m = mergeMaps({ "s:a:b": { done: true, at: 1 } }, { "e:x": { done: true, at: 2 } });
    expect(Object.keys(m).sort()).toEqual(["e:x", "s:a:b"]);
  });
  it("anahtar doğrulaması", () => {
    expect(KEY_RE.test("e:m1-e1")).toBe(true);
    expect(KEY_RE.test("s:pointer-temelleri:demo-1")).toBe(true);
    expect(KEY_RE.test("x:foo")).toBe(false);
    expect(KEY_RE.test("e:../etc")).toBe(false);
  });
});
