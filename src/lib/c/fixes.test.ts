import { describe, expect, it } from "vitest";
import { runProgram } from "./index";

const H = "#include <stdio.h>\n#include <stdlib.h>\n";
const run = (b: string, o = {}) => runProgram(H + b, o);

describe("Opus incelemesinde bulunan hatalar", () => {
  it("koşulsuz boş for(;;) sekmeyi dondurmaz, işlem sınırıyla durur", () => {
    const t0 = Date.now();
    const r = run("int main(){for(;;){}return 0;}");
    expect(r.error?.code).toBe("step-limit");
    expect(Date.now() - t0).toBeLessThan(8000);
  });

  it("uzun ama sonlanan döngü hata değil: adım sınırı yalnızca görüntü almayı keser", () => {
    const r = run('int main(){int i=0;while(i<20000)i++;printf("%d",i);return 0;}');
    expect(r.ok).toBe(true);
    expect(r.stdout).toBe("20000");
    expect(r.truncated).toBe(true);
    expect(r.snapshots.at(-1)!.kind).toBe("end");
  });

  it("NaN -> long dönüşümü yorumlayıcıyı çökertmez", () => {
    expect(() => run("int main(){long x=0.0/0.0;return 0;}")).not.toThrow();
  });

  it("iç içe başlatıcı: eksik elemanlar doğru yerde sıfırlanır", () => {
    const r = run('int main(){int m[2][2]={{1},{3,4}};printf("%d %d %d %d",m[0][0],m[0][1],m[1][0],m[1][1]);return 0;}');
    expect(r.stdout).toBe("1 0 3 4");
  });

  it("süslü parantez atlanmış başlatıcı", () => {
    const r = run('int main(){int m[2][2]={1,2,3,4};printf("%d %d",m[0][1],m[1][0]);return 0;}');
    expect(r.stdout).toBe("2 3");
  });

  it("struct içindeki dizi/string alanı başlatılır", () => {
    const r = run('struct S{char n[4];int a;};int main(){struct S s={"Ali",20};printf("%s %d",s.n,s.a);return 0;}');
    expect(r.error).toBeUndefined();
    expect(r.stdout).toBe("Ali 20");
  });

  it("işaretli/işaretsiz karşılaştırma C kurallarına uyar", () => {
    const r = run('int main(){printf("%d %d",-1<0u,-1<0);return 0;}');
    expect(r.stdout).toBe("0 1");
  });

  it("const değişkene atama hatadır", () => {
    const r = run("int main(){const int x=5;x=6;return 0;}");
    expect(r.error?.code).toBe("const");
  });

  it("const char* gösterdiği değil işaretçinin kendisi değiştirilebilir", () => {
    const r = run('int main(){const char *s="a";s="b";printf("%s",s);return 0;}');
    expect(r.error).toBeUndefined();
    expect(r.stdout).toBe("b");
  });

  it("static yerel değişken sessizce yanlış çalışmak yerine açıkça desteklenmez", () => {
    const r = run("int f(){static int c=0;c++;return c;}int main(){f();return 0;}");
    expect(r.error?.kind).toBe("unsupported");
  });

  it("cout ile char** içeriği string olarak yazılır", () => {
    const r = runProgram('#include <iostream>\nint main(){const char *s="hi";const char **q=&s;std::cout<<*q<<std::endl;return 0;}');
    expect(r.stdout).toBe("hi\n");
  });

  it("printf tür uyuşmazlığı uyarı üretir", () => {
    const r = run('int main(){printf("%d",3.5);return 0;}');
    expect(r.snapshots.some((s) => s.warnings.some((w) => /tanımsız davranış/.test(w)))).toBe(true);
  });

  it("izleme ifadesinde metin sabiti belleği kaydırmaz (saf değil)", () => {
    const r = run('int main(){int x=1;return 0;}', { watch: ['"abc"'] });
    expect(r.snapshots[0].watch!['"abc"'].error).toBe(true);
  });
});
