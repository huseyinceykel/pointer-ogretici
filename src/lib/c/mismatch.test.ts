import { describe, expect, it } from "vitest";
import { runProgram } from "./index";
const H = "#include <stdio.h>\n#include <stdlib.h>\n";
const warns = (c: string) => runProgram(H + c).snapshots.flatMap((s) => s.warnings ?? []);
describe("uyumsuz pointer türü uyarısı", () => {
  it("char* = &int uyarır", () => {
    expect(warns("int main(){ int x=1; char *c=&x; return 0; }").some((w) => w.includes("uyumsuz pointer"))).toBe(true);
  });
  it("cast, void*, malloc ve aynı tür uyarmaz", () => {
    for (const c of [
      "int main(){ int x=1; char *c=(char*)&x; return 0; }",
      "int main(){ int *p=(int*)malloc(4); free(p); return 0; }",
      "int main(){ int a[3]={1,2,3}; int *p=a; int *q=&a[1]; return 0; }",
      "int main(){ int x=1; void *v=&x; int *p=(int*)v; return 0; }",
      "int main(){ int *p=NULL; return 0; }",
    ]) expect(warns(c).filter((w) => w.includes("uyumsuz")), c).toEqual([]);
  });
});
