import { describe, expect, it } from "vitest";
import { runProgram } from "./index";

const run = (body: string, opts = {}) => runProgram(`#include <stdio.h>\n#include <stdlib.h>\n${body}`, opts);
const out = (body: string) => {
  const r = run(body);
  if (!r.ok) throw new Error(`${r.error?.message} (satır ${r.error?.line})`);
  return r.stdout;
};

describe("temel", () => {
  it("değişken, pointer ve dereference", () => {
    expect(out(`int main(){int x=5;int*p=&x;*p=10;printf("%d %d\\n",x,*p);return 0;}`)).toBe("10 10\n");
  });
  it("p = q yalnızca adresi kopyalar", () => {
    expect(out(`int main(){int a=1,b=2;int*p=&a;int*q=&b;p=q;*p=9;printf("%d %d %d",a,b,p==q);return 0;}`)).toBe("1 9 1");
  });
  it("sizeof türleri", () => {
    expect(
      out(`int main(){int a[10];int*p=a;printf("%d %d %d %d %d %d",(int)sizeof(int),(int)sizeof(char),(int)sizeof(double),(int)sizeof(int*),(int)sizeof(a),(int)sizeof(p));return 0;}`),
    ).toBe("4 1 8 8 40 8");
  });
  it("tamsayı bölmesi ve mod", () => {
    expect(out(`int main(){printf("%d %d %d %.2f",7/2,-7/2,-7%3,7/2.0);return 0;}`)).toBe("3 -3 -1 3.50");
  });
  it("char aritmetiği ve taşma", () => {
    expect(out(`int main(){char c=127;c=c+1;unsigned int u=0;u=u-1;printf("%d %u",c,u);return 0;}`)).toBe("-128 4294967295");
  });
});

describe("pointer aritmetiği ve diziler", () => {
  it("p+1 türe göre ilerler", () => {
    expect(out(`int main(){int a[3]={10,20,30};int*p=a;printf("%d %d %d",*(p+1),p[2],(int)((char*)(p+1)-(char*)p));return 0;}`)).toBe("20 30 4");
  });
  it("double dizisinde 8 bayt", () => {
    expect(out(`int main(){double d[3]={1.5,2.5,3.5};double*p=d;printf("%d %.1f",(int)((char*)(p+1)-(char*)p),*(p+2));return 0;}`)).toBe("8 3.5");
  });
  it("a[i] == *(a+i), pointer farkı eleman sayısı verir", () => {
    expect(out(`int main(){int a[5]={1,2,3,4,5};int*p=&a[4];printf("%d %d %d",a[3]==*(a+3),(int)(p-a),*(p-1));return 0;}`)).toBe("1 4 4");
  });
  it("++ ve -- pointer üzerinde", () => {
    expect(out(`int main(){int a[3]={7,8,9};int*p=a;p++;int v=*p++;printf("%d %d",v,*p);return 0;}`)).toBe("8 9");
  });
  it("dizi başlatıcı eksik elemanları sıfırlar", () => {
    expect(out(`int main(){int a[5]={1,2};printf("%d %d %d",a[1],a[2],a[4]);return 0;}`)).toBe("2 0 0");
  });
  it("karakter dizisi ve string", () => {
    expect(out(`int main(){char s[]="abc";char*p="xyz";printf("%s %s %d %d",s,p,(int)strlen(s),(int)sizeof(s));return 0;}`)).toBe("abc xyz 3 4");
  });
  it("2 boyutlu dizi", () => {
    expect(out(`int main(){int m[2][3]={{1,2,3},{4,5,6}};printf("%d %d",m[1][2],(int)sizeof(m));return 0;}`)).toBe("6 24");
  });
});

describe("fonksiyonlar", () => {
  it("değerle geçirme takas etmez, adresle geçirme eder", () => {
    expect(
      out(`void bad(int a,int b){int t=a;a=b;b=t;}
void swap(int*a,int*b){int t=*a;*a=*b;*b=t;}
int main(){int x=1,y=2;bad(x,y);printf("%d %d ",x,y);swap(&x,&y);printf("%d %d",x,y);return 0;}`),
    ).toBe("1 2 2 1");
  });
  it("diziyi fonksiyona geçirme (pointer olarak)", () => {
    expect(
      out(`int sum(int*a,int n){int s=0;for(int i=0;i<n;i++)s+=a[i];return s;}
void rev(int a[],int n){for(int i=0;i<n/2;i++){int t=a[i];a[i]=a[n-1-i];a[n-1-i]=t;}}
int main(){int a[4]={1,2,3,4};rev(a,4);printf("%d %d %d",sum(a,4),a[0],a[3]);return 0;}`),
    ).toBe("10 4 1");
  });
  it("özyineleme", () => {
    expect(out(`int f(int n){if(n<=1)return 1;return n*f(n-1);}int main(){printf("%d",f(6));return 0;}`)).toBe("720");
  });
  it("C++ referans parametresi", () => {
    expect(out(`void inc(int&x){x++;}int main(){int a=4;inc(a);inc(a);printf("%d",a);return 0;}`)).toBe("6");
  });
  it("sizeof dizi parametresi pointer boyutudur", () => {
    expect(out(`int f(int a[]){return (int)sizeof(a);}int main(){int x[10];printf("%d %d",(int)sizeof(x),f(x));return 0;}`)).toBe("40 8");
  });
});

describe("dinamik bellek", () => {
  it("malloc/free ve sızıntı yok", () => {
    const r = run(`int main(){int*p=(int*)malloc(3*sizeof(int));p[0]=1;p[1]=2;p[2]=3;printf("%d",p[0]+p[1]+p[2]);free(p);return 0;}`);
    expect(r.stdout).toBe("6");
    expect(r.leaks).toBe(0);
    expect(r.ok).toBe(true);
  });
  it("sızıntıyı bildirir", () => {
    const r = run(`int main(){int*p=(int*)malloc(8);*p=1;return 0;}`);
    expect(r.leaks).toBe(1);
    expect(r.snapshots.at(-1)!.warnings.join(" ")).toMatch(/sızıntı/);
  });
  it("calloc sıfırlar", () => {
    expect(out(`int main(){int*p=(int*)calloc(3,sizeof(int));printf("%d%d%d",p[0],p[1],p[2]);free(p);return 0;}`)).toBe("000");
  });
  it("free sonrası erişim: dangling", () => {
    const r = run(`int main(){int*p=(int*)malloc(4);*p=5;free(p);printf("%d",*p);return 0;}`);
    expect(r.ok).toBe(false);
    expect(r.error?.code).toBe("dangling-heap");
  });
  it("free sonrası p NULL olmaz", () => {
    expect(out(`int main(){int*p=(int*)malloc(4);free(p);printf("%d",p!=NULL);return 0;}`)).toBe("1");
  });
  it("çift free", () => {
    const r = run(`int main(){int*p=(int*)malloc(4);free(p);free(p);return 0;}`);
    expect(r.error?.code).toBe("double-free");
  });
  it("NULL dereference", () => {
    const r = run(`int main(){int*p=NULL;*p=1;return 0;}`);
    expect(r.error?.code).toBe("null");
  });
  it("başlatılmamış (wild) pointer", () => {
    const r = run(`int main(){int*p;*p=1;return 0;}`);
    expect(r.ok).toBe(false);
    expect(["wild", "oob"]).toContain(r.error?.code);
  });
  it("dizi sınırı aşımı", () => {
    const r = run(`int main(){int a[3]={1,2,3};a[3]=9;return 0;}`);
    expect(r.error?.code).toBe("oob");
  });
  it("yerel değişkenin adresini döndürmek: dangling", () => {
    const r = run(`int* f(){int x=5;return &x;}int main(){int*p=f();printf("%d",*p);return 0;}`);
    expect(r.error?.code).toBe("dangling-stack");
  });
  it("C++ new/delete", () => {
    const r = run(`int main(){int*p=new int(7);int*a=new int[3];a[1]=4;printf("%d %d",*p,a[1]);delete p;delete[] a;return 0;}`);
    expect(r.stdout).toBe("7 4");
    expect(r.leaks).toBe(0);
  });
});

describe("yapılar ve bağlı liste", () => {
  it("struct, ., ->", () => {
    expect(out(`struct P{int x;int y;};int main(){struct P a={3,4};struct P*p=&a;p->x=10;printf("%d %d %d",a.x,p->y,(int)sizeof(a));return 0;}`)).toBe("10 4 8");
  });
  it("bağlı liste", () => {
    expect(
      out(`struct Node{int val;struct Node*next;};
int main(){
  struct Node*h=NULL;
  for(int i=1;i<=3;i++){struct Node*n=(struct Node*)malloc(sizeof(struct Node));n->val=i;n->next=h;h=n;}
  int s=0;struct Node*c=h;
  while(c!=NULL){s=s*10+c->val;struct Node*t=c;c=c->next;free(t);}
  printf("%d",s);return 0;}`),
    ).toBe("321");
  });
  it("pointer'a pointer", () => {
    expect(out(`int main(){int x=3;int*p=&x;int**pp=&p;**pp=8;printf("%d %d",x,*p);return 0;}`)).toBe("8 8");
  });
  it("struct hizalama", () => {
    expect(out(`struct S{char c;int i;char d;};int main(){printf("%d",(int)sizeof(struct S));return 0;}`)).toBe("12");
  });
});

describe("çıktı ve araçlar", () => {
  it("printf biçimleri", () => {
    expect(out(`int main(){printf("[%5d][%-5d][%05d][%x][%c][%s][%.3f][%%]",42,42,42,255,65,"hi",3.14159);return 0;}`)).toBe(
      "[   42][42   ][00042][ff][A][hi][3.142][%]",
    );
  });
  it("cout", () => {
    const r = runProgram(`#include <iostream>\nusing namespace std;\nint main(){int x=5;double d=2.5;cout<<"x="<<x<<" d="<<d<<endl;return 0;}`);
    expect(r.error).toBeUndefined();
    expect(r.stdout).toBe("x=5 d=2.5\n");
  });
  it("watch ifadeleri", () => {
    const r = run(`int main(){int x=5;int*p=&x;*p=7;return 0;}`, { watch: ["x", "*p", "p==&x"] });
    const last = r.snapshots.at(-1)!;
    expect(last.watch!["x"].text).toBe("7");
    expect(last.watch!["*p"].text).toBe("7");
    expect(last.watch!["p==&x"].text).toBe("1");
  });
  it("sonsuz döngü adım sınırıyla durur", () => {
    const r = run(`int main(){while(1){}return 0;}`, { maxOps: 20000 });
    expect(r.error?.code).toBe("step-limit");
  });
  it("sözdizimi hatası", () => {
    const r = run(`int main(){\n int x = 5\n return 0;}`);
    expect(r.ok).toBe(false);
    expect(r.error?.kind).toBe("syntax");
  });
  it("#define", () => {
    expect(out(`#define N 3\nint main(){int a[N]={1,2,3};printf("%d",a[N-1]);return 0;}`)).toBe("3");
  });
  it("adımlar: bellek tablosu ve ok bilgisi", () => {
    const r = run(`int main(){int x=5;int*p=&x;return 0;}`);
    const s = r.snapshots.find((x) => x.frames[0]?.vars.some((v) => v.name === "p" && v.cells[0].ptr?.kind === "alloc"))!;
    expect(s).toBeTruthy();
    const p = s.frames[0].vars.find((v) => v.name === "p")!;
    expect(p.cells[0].ptr!.target).toBe("x");
  });
});
