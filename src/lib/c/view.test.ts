import { describe, expect, it } from "vitest";
import { runProgram } from "./index";

const last = (src: string) => {
  const r = runProgram(src);
  return r.snapshots.at(-1)!;
};

describe("bellek görünümü verisi", () => {
  it("int küçük-endian baytları", () => {
    const s = last(`int main(){int x=258;return 0;}`);
    const c = s.frames[0].vars[0].cells[0];
    expect(c.bytes).toBe("02 01 00 00");
    expect(c.size).toBe(4);
  });
  it("başlatılmamış baytlar ?? görünür", () => {
    const s = runProgram(`int main(){int x;x=1;return 0;}`).snapshots[2];
    expect(s.frames[0].vars[0].cells[0].bytes).toBe("?? ?? ?? ??");
  });
  it("struct dolgu hücresi üretir", () => {
    const s = last(`struct S{char c;int i;};int main(){struct S a={1,2};return 0;}`);
    const cells = s.frames[0].vars[0].cells;
    expect(cells.map((c) => c.state)).toEqual(["ok", "pad", "ok"]);
    expect(cells[1].size).toBe(3);
  });
  it("sp ve öbek tepe bilgisi", () => {
    const s = last(`#include <stdlib.h>\nint main(){int*p=(int*)malloc(4);return 0;}`);
    expect(s.mem.sp).toBeLessThan(s.mem.stackTop);
    expect(s.mem.heapTop).toBeGreaterThan(s.mem.heapBase);
  });
});
