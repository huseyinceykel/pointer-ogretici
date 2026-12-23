import { parseExpression, parseProgram } from "./parser";
import {
  CError, ptrTo,
  T_CHAR, T_DOUBLE, T_FLOAT, T_INT, T_LONG, T_SIZE, T_UINT, T_VOID,
  type CType, type Declarator, type Expr, type FuncDecl, type Init, type Program, type Stmt, type Types,
} from "./types";

// ================= Dışa açık veri tipleri (arayüzün tükettiği) =================
export type PtrKind = "null" | "alloc" | "dangling" | "wild";
export interface PtrInfo {
  kind: PtrKind;
  addr: number;
  allocId?: number;
  offset?: number;
  /** insan okunur hedef, ör. "a[2]" */
  target?: string;
}
export type CellState = "ok" | "uninit" | "null" | "dangling" | "wild" | "dead" | "pad";
export interface Cell {
  /** bellekteki ham baytlar, küçük-endian sırasıyla, onaltılık ("05 00 00 00"); başlatılmamış bayt "??" */
  bytes?: string;
  label: string;
  addr: number;
  size: number;
  type: string;
  display: string;
  sub?: string;
  state: CellState;
  ptr?: PtrInfo;
}
export interface VarView {
  id: number;
  name: string;
  type: string;
  addr: number;
  size: number;
  cells: Cell[];
  summary?: string;
  isRef?: boolean;
  truncated?: boolean;
}
export interface HeapView {
  id: number;
  addr: number;
  size: number;
  freed: boolean;
  leaked: boolean;
  type: string;
  cells: Cell[];
}
export interface FrameView {
  id: number;
  fn: string;
  callLine: number | null;
  vars: VarView[];
}
export interface WatchValue {
  /** değişken henüz tanımlanmadı (hata değil, sönük gösterilir) */
  pending?: boolean;
  text: string;
  n?: number;
  error?: boolean;
}
export interface MemInfo {
  stackTop: number;
  sp: number;
  heapBase: number;
  heapTop: number;
  dataBase: number;
}
export interface Snapshot {
  mem: MemInfo;
  step: number;
  line: number;
  kind: "stmt" | "call" | "return" | "end" | "error";
  note: string;
  frames: FrameView[];
  globals: VarView[];
  heap: HeapView[];
  out: string;
  warnings: string[];
  error?: { message: string; code?: string; kind: string; line: number };
  watch?: Record<string, WatchValue>;
}
export interface RunResult {
  ok: boolean;
  /** adım sınırı aşıldı: program sonuna kadar çalıştı ama yalnızca ilk adımlar gösteriliyor */
  truncated?: boolean;
  snapshots: Snapshot[];
  stdout: string;
  exitCode: number | null;
  error?: { message: string; code?: string; kind: string; line: number };
  leaks: number;
}
export interface RunOptions {
  watch?: string[];
  maxSteps?: number;
  /** toplam işlem sınırı (sonsuz döngüleri keser) */
  maxOps?: number;
}

// ================= İç yapılar =================
interface RV {
  t: CType;
  v: number;
}
interface LV {
  addr: number;
  t: CType;
}
interface Alloc {
  id: number;
  addr: number;
  size: number;
  kind: "stack" | "global" | "heap" | "literal";
  name?: string;
  type?: CType;
  live: boolean;
  deadReason?: "free" | "scope" | "frame";
  frameId?: number;
  hint?: CType;
}
interface VarSlot {
  isConst?: boolean;
  name: string;
  type: CType; // refs için taban tür
  addr: number;
  allocId: number;
  isRef: boolean;
}
interface Frame {
  id: number;
  fn: string;
  callLine: number | null;
  scopes: Map<string, VarSlot>[];
}
type Sig = { k: "break" } | { k: "continue" } | { k: "return"; rv?: RV };

class ExitSignal {
  constructor(public code: number) {}
}

class Seg {
  buf: Uint8Array;
  init: Uint8Array;
  dv: DataView;
  constructor(public base: number, public size: number) {
    this.buf = new Uint8Array(size);
    this.init = new Uint8Array(size);
    this.dv = new DataView(this.buf.buffer);
  }
  has(addr: number, n: number) {
    return addr >= this.base && addr + n <= this.base + this.size;
  }
}

const DATA_BASE = 0x404000;
const HEAP_BASE = 0x1c2000;
const STACK_TOP = 0x61ff00;
const STACK_SIZE = 16384;

const hex = (n: number) => "0x" + n.toString(16);

function hash32(n: number): number {
  let h = (n ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function fmtDouble(v: number): string {
  if (Number.isNaN(v)) return "nan";
  if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return `${v}.0`;
  return String(Number(v.toPrecision(10)));
}
function fmtG(v: number): string {
  if (Number.isNaN(v)) return "nan";
  if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e6 || a < 1e-4) {
    const e = v.toExponential(5).replace(/\.?0+e/, "e");
    return e.replace(/e([+-])(\d)$/, "e$10$2");
  }
  return String(Number(v.toPrecision(6)));
}

export class Machine {
  types: Types;
  funcs: Map<string, FuncDecl>;
  data = new Seg(DATA_BASE, 2048);
  heap = new Seg(HEAP_BASE, 8192);
  stack = new Seg(STACK_TOP - STACK_SIZE, STACK_SIZE);
  allocs: Alloc[] = [];
  nextAlloc = 1;
  nextFrame = 1;
  sp = STACK_TOP;
  dataTop = DATA_BASE;
  heapTop = HEAP_BASE;
  literals = new Map<string, number>();
  globals = new Map<string, VarSlot>();
  frames: Frame[] = [];
  snapshots: Snapshot[] = [];
  out = "";
  pendingWarnings: string[] = [];
  silent = false;
  curLine = 0;
  maxSteps: number;
  maxOps: number;
  ops = 0;
  truncated = false;
  errorCaptured = false;
  watchAst: { src: string; e: Expr }[] = [];

  constructor(public prog: Program, opts: RunOptions = {}) {
    this.types = prog.types;
    this.funcs = prog.funcs;
    this.maxSteps = opts.maxSteps ?? 1500;
    this.maxOps = opts.maxOps ?? 2_000_000;
    this.data.init.fill(1);
    for (const w of opts.watch ?? []) {
      try {
        const e = parseExpression(w, prog);
        if (!this.isPure(e)) throw new CError("İzleme ifadesi yan etki içeremez", 0, "syntax");
        this.watchAst.push({ src: w, e });
      } catch {
        this.watchAst.push({ src: w, e: { k: "num", v: NaN, dbl: true, line: 0 } });
      }
    }
  }

  isPure(e: Expr): boolean {
    switch (e.k) {
      case "assign": case "incdec": case "call": case "new": case "str": return false;
      case "un": return this.isPure(e.e);
      case "bin": return this.isPure(e.l) && this.isPure(e.r);
      case "cond": return this.isPure(e.c) && this.isPure(e.a) && this.isPure(e.b);
      case "idx": return this.isPure(e.e) && this.isPure(e.i);
      case "mem": return this.isPure(e.e);
      case "cast": return this.isPure(e.e);
      case "sizeofE": return true;
      default: return true;
    }
  }

  // ---------------- bellek ----------------
  segFor(addr: number, n: number): Seg | null {
    if (this.stack.has(addr, n)) return this.stack;
    if (this.heap.has(addr, n)) return this.heap;
    if (this.data.has(addr, n)) return this.data;
    return null;
  }

  findLive(addr: number, n: number): Alloc | undefined {
    for (const a of this.allocs) {
      if (a.live && addr >= a.addr && addr + n <= a.addr + a.size) return a;
    }
    return undefined;
  }
  findAny(addr: number): Alloc | undefined {
    let dead: Alloc | undefined;
    for (const a of this.allocs) {
      if (addr >= a.addr && addr < a.addr + Math.max(a.size, 1)) {
        if (a.live) return a;
        dead = a;
      }
    }
    return dead;
  }

  fail(msg: string, code: string, line = this.curLine): never {
    throw new CError(msg, line, "runtime", code);
  }

  check(addr: number, n: number, op: "read" | "write"): Alloc {
    const a = this.findLive(addr, n);
    if (a) {
      if (op === "write" && a.kind === "literal")
        this.fail("Metin sabiti (string literal) değiştirilemez: salt okunur bellek bölgesine yazılamaz.", "literal-write");
      return a;
    }
    if (addr < 4096)
      this.fail(`NULL pointer'ın gösterdiği yere erişildi (adres ${hex(addr)}). Gerçek programda segmentation fault olurdu.`, "null");
    const dead = this.findAny(addr);
    if (dead && !dead.live) {
      if (dead.deadReason === "free")
        this.fail("Serbest bırakılmış (free/delete) belleğe erişildi: bu bir dangling pointer hatasıdır.", "dangling-heap");
      if (dead.deadReason === "frame")
        this.fail("Fonksiyon bittiği için artık geçersiz olan yerel değişkene erişildi: dangling pointer.", "dangling-stack");
      this.fail("Kapsamı (bloğu) biten bir değişkene erişildi: dangling pointer.", "dangling-stack");
    }
    for (const x of this.allocs) {
      if (!x.live) continue;
      if (addr + n > x.addr - 16 && addr < x.addr + x.size + 16)
        this.fail(
          `Bellek sınırı aşıldı: ${x.name ? `"${x.name}"` : "blok"} için ayrılan ${x.size} baytın dışına erişildi (tanımsız davranış).`,
          "oob",
        );
    }
    this.fail(`Geçersiz adres ${hex(addr)}: başlatılmamış (wild) pointer ya da rastgele bir adres kullanıldı.`, "wild");
  }

  allInit(addr: number, n: number): boolean {
    const s = this.segFor(addr, n);
    if (!s) return false;
    const o = addr - s.base;
    for (let i = 0; i < n; i++) if (!s.init[o + i]) return false;
    return true;
  }

  rawRead(addr: number, t: CType): number {
    const s = this.segFor(addr, this.types.sizeOf(t))!;
    const o = addr - s.base;
    if (t.k === "ptr") return Number(s.dv.getBigUint64(o, true));
    if (t.k === "float") return t.size === 4 ? s.dv.getFloat32(o, true) : s.dv.getFloat64(o, true);
    if (t.k === "int") {
      switch (t.size) {
        case 1: return t.uns ? s.dv.getUint8(o) : s.dv.getInt8(o);
        case 2: return t.uns ? s.dv.getUint16(o, true) : s.dv.getInt16(o, true);
        case 4: return t.uns ? s.dv.getUint32(o, true) : s.dv.getInt32(o, true);
        default: return t.uns ? Number(s.dv.getBigUint64(o, true)) : Number(s.dv.getBigInt64(o, true));
      }
    }
    return 0;
  }

  rawWrite(addr: number, t: CType, v: number) {
    const size = this.types.sizeOf(t);
    const s = this.segFor(addr, size)!;
    const o = addr - s.base;
    if (t.k === "ptr") s.dv.setBigUint64(o, BigInt(Math.max(0, Math.trunc(v))), true);
    else if (t.k === "float") {
      if (t.size === 4) s.dv.setFloat32(o, v, true);
      else s.dv.setFloat64(o, v, true);
    }
    else if (t.k === "int") {
      switch (t.size) {
        case 1: s.dv.setUint8(o, v & 0xff); break;
        case 2: s.dv.setUint16(o, v & 0xffff, true); break;
        case 4: s.dv.setUint32(o, v >>> 0, true); break;
        default: s.dv.setBigUint64(o, BigInt.asUintN(64, BigInt(Math.trunc(v))), true);
      }
    }
    for (let i = 0; i < size; i++) s.init[o + i] = 1;
  }

  load(addr: number, t: CType): number {
    const size = this.types.sizeOf(t);
    this.check(addr, size, "read");
    if (!this.allInit(addr, size)) {
      if (!this.silent) this.pendingWarnings.push(`Başlatılmamış bellek okundu (${hex(addr)}): değer belirsiz (çöp değer).`);
      const h = hash32(addr);
      if (t.k === "ptr") return 0x7ffc0000 + ((h >>> 4) & 0xfff) * 8;
      if (t.k === "float") return 0;
      return t.k === "int" && t.size >= 4 ? (h % 20000) - 5000 : h & 0x3f;
    }
    return this.rawRead(addr, t);
  }

  store(addr: number, t: CType, v: number) {
    const size = this.types.sizeOf(t);
    this.check(addr, size, "write");
    this.rawWrite(addr, t, v);
  }

  copyBytes(dst: number, src: number, n: number) {
    this.check(src, n, "read");
    this.check(dst, n, "write");
    const ss = this.segFor(src, n)!;
    const ds = this.segFor(dst, n)!;
    const tmp = ss.buf.slice(src - ss.base, src - ss.base + n);
    const tin = ss.init.slice(src - ss.base, src - ss.base + n);
    ds.buf.set(tmp, dst - ds.base);
    ds.init.set(tin, dst - ds.base);
  }

  // ---------------- ayırıcılar ----------------
  allocStack(size: number, align: number, name: string, type: CType, frameId?: number): Alloc {
    const addr = Math.floor((this.sp - size) / align) * align;
    if (addr < this.stack.base) this.fail("Yığın (stack) taştı: çok fazla iç içe çağrı veya çok büyük yerel değişken.", "stack-overflow");
    this.sp = addr;
    this.allocs = this.allocs.filter((x) => x.live || x.kind === "heap" || x.addr + x.size <= addr || x.addr >= addr + size);
    const a: Alloc = { id: this.nextAlloc++, addr, size, kind: "stack", name, type, live: true, frameId };
    this.allocs.push(a);
    const o = addr - this.stack.base;
    this.stack.init.fill(0, o, o + size);
    return a;
  }

  allocData(size: number, align: number, name: string, type: CType | undefined, kind: "global" | "literal"): Alloc {
    const addr = Math.ceil(this.dataTop / align) * align;
    if (addr + size > this.data.base + this.data.size) this.fail("Global veri alanı doldu.", "data-full");
    this.dataTop = addr + size;
    const a: Alloc = { id: this.nextAlloc++, addr, size, kind, name, type, live: true };
    this.allocs.push(a);
    return a;
  }

  mallocBlock(size: number, zero: boolean, hint?: CType): number {
    if (size <= 0) size = 1;
    const addr = Math.ceil((this.heapTop + 16) / 16) * 16;
    if (addr + size > this.heap.base + this.heap.size) return 0;
    this.heapTop = addr + size;
    const a: Alloc = { id: this.nextAlloc++, addr, size, kind: "heap", live: true, hint };
    this.allocs.push(a);
    const o = addr - this.heap.base;
    this.heap.buf.fill(0, o, o + size);
    this.heap.init.fill(zero ? 1 : 0, o, o + size);
    return addr;
  }

  freeBlock(addr: number, what: string) {
    if (addr === 0) return;
    const a = this.allocs.find((x) => x.kind === "heap" && x.addr === addr);
    if (!a) {
      const any = this.findAny(addr);
      if (any && any.kind !== "heap")
        this.fail(`${what}: yığındaki (stack) veya global bir değişkenin adresi serbest bırakılamaz.`, "bad-free");
      this.fail(`${what}: ${hex(addr)} adresi malloc/new ile ayrılmış bir bloğun başı değil.`, "bad-free");
    }
    if (!a!.live) this.fail(`${what}: bu blok zaten serbest bırakılmış (double free).`, "double-free");
    a!.live = false;
    a!.deadReason = "free";
  }

  internString(s: string): number {
    const hit = this.literals.get(s);
    if (hit !== undefined) return hit;
    const a = this.allocData(s.length + 1, 1, `"${s.length > 12 ? s.slice(0, 12) + "…" : s}"`, { k: "arr", of: T_CHAR, n: s.length + 1 }, "literal");
    for (let i = 0; i < s.length; i++) this.rawWrite(a.addr + i, T_CHAR, s.charCodeAt(i) & 0xff);
    this.rawWrite(a.addr + s.length, T_CHAR, 0);
    this.literals.set(s, a.addr);
    return a.addr;
  }

  readCString(addr: number, max = 1024): string {
    let s = "";
    for (let i = 0; i < max; i++) {
      this.check(addr + i, 1, "read");
      const c = this.load(addr + i, T_CHAR) & 0xff;
      if (c === 0) return s;
      s += String.fromCharCode(c);
    }
    return s;
  }

  noteHint(value: number, pt: CType) {
    if (pt.k !== "ptr" || pt.to.k === "void") return;
    const a = this.allocs.find((x) => x.kind === "heap" && x.addr === value);
    if (a && !a.hint) a.hint = pt.to;
  }

  // ---------------- ortam ----------------
  get frame(): Frame | undefined {
    return this.frames[this.frames.length - 1];
  }
  lookup(name: string): VarSlot | undefined {
    const f = this.frame;
    if (f) {
      for (let i = f.scopes.length - 1; i >= 0; i--) {
        const s = f.scopes[i].get(name);
        if (s) return s;
      }
    }
    return this.globals.get(name);
  }

  declare(d: Declarator, line: number, frameId?: number): VarSlot {
    const f = this.frame;
    const size = this.types.sizeOf(d.type, line);
    const align = Math.min(8, Math.max(1, this.types.alignOf(d.type, line)));
    const a = f
      ? this.allocStack(size, align, d.name, d.type, f.id)
      : this.allocData(size, align, d.name, d.type, "global");
    if (!f) {
      const o = a.addr - this.data.base;
      this.data.init.fill(1, o, o + size);
    }
    const slot: VarSlot = { name: d.name, type: d.type, addr: a.addr, allocId: a.id, isRef: false, isConst: d.isConst };
    if (f) {
      const sc = f.scopes[f.scopes.length - 1];
      if (sc.has(d.name)) throw new CError(`"${d.name}" bu blokta zaten tanımlı`, line, "syntax");
      sc.set(d.name, slot);
    } else this.globals.set(d.name, slot);
    void frameId;
    return slot;
  }

  // ---------------- tür yardımcıları ----------------
  decay(rv: RV): RV {
    return rv;
  }
  usual(a: CType, b: CType): CType {
    if (a.k === "float" || b.k === "float") {
      const sa = a.k === "float" ? a.size : 0;
      const sb = b.k === "float" ? b.size : 0;
      return Math.max(sa, sb) === 8 ? T_DOUBLE : T_FLOAT;
    }
    type IntT = Extract<CType, { k: "int" }>;
    const ia = (a.k === "int" ? a : T_LONG) as IntT;
    const ib = (b.k === "int" ? b : T_LONG) as IntT;
    if (ia.size === 8 || ib.size === 8) {
      const big = ia.size === 8 && ib.size === 8 ? (ia.uns ? ia : ib) : ia.size === 8 ? ia : ib;
      return big.uns ? T_SIZE : T_LONG;
    }
    if ((ia.size === 4 && ia.uns) || (ib.size === 4 && ib.uns)) return T_UINT;
    return T_INT;
  }
  wrap(v: number, t: CType): number {
    if (t.k === "float") return t.size === 4 ? Math.fround(v) : v;
    if (t.k === "ptr") return Math.max(0, Math.trunc(v));
    if (t.k !== "int") return v;
    if (t.label === "bool") return v ? 1 : 0;
    const x = Math.trunc(v);
    switch (t.size) {
      case 1: return t.uns ? x & 0xff : (x << 24) >> 24;
      case 2: return t.uns ? x & 0xffff : (x << 16) >> 16;
      case 4: return t.uns ? x >>> 0 : x | 0;
      default: return t.uns ? Number(BigInt.asUintN(64, BigInt(x))) : Number(BigInt.asIntN(64, BigInt(x)));
    }
  }
  /** Örtük (cast olmayan) pointer atamasında pointee türleri farklıysa derleyici uyarısı üretir. */
  private warnPtrMismatch(rv: RV, to: Extract<CType, { k: "ptr" }>) {
    if (this.silent) return;
    const src = rv.t.k === "ptr" ? rv.t.to : rv.t.k === "arr" ? rv.t.of : null;
    if (!src || src.k === "void" || to.to.k === "void") return;
    const name = (t: CType): string => t.k === "int" || t.k === "float" ? t.label : t.k === "struct" ? `struct ${t.name}` : t.k === "ptr" ? `${name(t.to)} *` : t.k === "arr" ? `${name(t.of)}[]` : "void";
    const same = (a: CType, b: CType): boolean =>
      a.k !== b.k ? false
        : a.k === "int" && b.k === "int" ? a.size === b.size && a.uns === b.uns
        : a.k === "float" && b.k === "float" ? a.size === b.size
        : a.k === "struct" && b.k === "struct" ? a.name === b.name
        : a.k === "ptr" && b.k === "ptr" ? same(a.to, b.to)
        : a.k === "arr" && b.k === "arr" ? same(a.of, b.of)
        : true;
    if (same(src, to.to)) return;
    const msg = `Uyarı: uyumsuz pointer türü: ${name(src)} * türündeki adres ${name(to.to)} * türüne atandı. Gerçek derleyici de uyarır; *p ile okunan bayt sayısı ve yorum bozulur. Gerekiyorsa açık dönüşüm (cast) kullan.`;
    if (!this.pendingWarnings.includes(msg)) this.pendingWarnings.push(msg);
  }

  convert(rv: RV, to: CType, implicit = true): RV {
    if (to.k === "void") return { t: to, v: 0 };
    if (to.k === "struct" || to.k === "arr") return rv;
    if (to.k === "ptr" && implicit) this.warnPtrMismatch(rv, to);
    if (to.k === "ptr") return { t: to, v: Math.max(0, Math.trunc(rv.v)) };
    return { t: to, v: this.wrap(rv.t.k === "float" && to.k === "int" ? Math.trunc(rv.v) : rv.v, to) };
  }

  truthy(rv: RV) {
    return rv.v !== 0;
  }

  // ---------------- statik tür (sizeof için) ----------------
  staticType(e: Expr): CType {
    switch (e.k) {
      case "num": return e.dbl ? T_DOUBLE : this.litType(e);
      case "chr": return T_INT;
      case "str": return { k: "arr", of: T_CHAR, n: e.v.length + 1 };
      case "null": return ptrTo(T_VOID);
      case "id": {
        const s = this.lookup(e.name);
        if (!s) this.fail(`"${e.name}" tanımlı değil`, "undeclared", e.line);
        return s!.type;
      }
      case "un": {
        const t = this.staticType(e.e);
        if (e.op === "*") return t.k === "ptr" ? t.to : t.k === "arr" ? t.of : T_INT;
        if (e.op === "&") return ptrTo(t);
        if (e.op === "!") return T_INT;
        return t.k === "int" || t.k === "float" ? this.usual(t, T_INT) : t;
      }
      case "idx": {
        const t = this.staticType(e.e);
        return t.k === "ptr" ? t.to : t.k === "arr" ? t.of : T_INT;
      }
      case "mem": {
        let t = this.staticType(e.e);
        if (t.k === "ptr") t = t.to;
        if (t.k === "struct") {
          const f = this.types.structs.get(t.name)?.fields.find((x) => x.name === e.name);
          if (f) return f.type;
        }
        return T_INT;
      }
      case "cast": return e.t;
      case "sizeofT": case "sizeofE": return T_SIZE;
      case "new": return ptrTo(e.t);
      case "call": return this.funcs.get(e.name)?.ret ?? (e.name === "malloc" || e.name === "calloc" ? ptrTo(T_VOID) : T_INT);
      case "cond": return this.staticType(e.a);
      case "assign": return this.staticType(e.l);
      case "incdec": return this.staticType(e.e);
      case "bin": {
        if (["==", "!=", "<", ">", "<=", ">=", "&&", "||"].includes(e.op)) return T_INT;
        const a = this.staticType(e.l);
        const b = this.staticType(e.r);
        const pa = a.k === "ptr" || a.k === "arr";
        const pb = b.k === "ptr" || b.k === "arr";
        if (pa && pb) return T_LONG;
        if (pa) return ptrTo(a.k === "ptr" ? a.to : (a as { of: CType }).of);
        if (pb) return ptrTo(b.k === "ptr" ? b.to : (b as { of: CType }).of);
        return this.usual(a, b);
      }
    }
  }

  // ---------------- ifade değerlendirme ----------------
  evalLV(e: Expr): LV {
    this.curLine = e.line || this.curLine;
    switch (e.k) {
      case "id": {
        const s = this.lookup(e.name);
        if (!s) this.fail(`"${e.name}" tanımlı değil (önce bildirilmeli).`, "undeclared", e.line);
        if (s!.isRef) return { addr: this.load(s!.addr, ptrTo(s!.type)), t: s!.type };
        return { addr: s!.addr, t: s!.type };
      }
      case "un": {
        if (e.op !== "*") break;
        const p = this.evalRV(e.e);
        if (p.t.k !== "ptr") this.fail("'*' yalnızca pointer üzerinde kullanılabilir.", "type", e.line);
        const to = (p.t as { to: CType }).to;
        if (to.k === "void") this.fail("void* doğrudan dereference edilemez; önce türlü bir pointer'a çevirin.", "type", e.line);
        return { addr: p.v, t: to };
      }
      case "idx": {
        const b = this.evalRV(e.e);
        const i = this.evalRV(e.i);
        if (b.t.k !== "ptr") this.fail("[] yalnızca dizi veya pointer üzerinde kullanılabilir.", "type", e.line);
        const to = (b.t as { to: CType }).to;
        return { addr: b.v + i.v * this.types.sizeOf(to, e.line), t: to };
      }
      case "mem": {
        let base: LV;
        if (e.arrow) {
          const p = this.evalRV(e.e);
          if (p.t.k !== "ptr" || (p.t as { to: CType }).to.k !== "struct")
            this.fail("'->' yalnızca yapı (struct) pointer'ı üzerinde kullanılabilir.", "type", e.line);
          base = { addr: p.v, t: (p.t as { to: CType }).to };
        } else base = this.evalLV(e.e);
        if (base.t.k !== "struct") this.fail("'.' yalnızca yapı (struct) üzerinde kullanılabilir.", "type", e.line);
        const def = this.types.structs.get((base.t as { name: string }).name);
        const f = def?.fields.find((x) => x.name === e.name);
        if (!f) this.fail(`Yapıda "${e.name}" alanı yok.`, "type", e.line);
        return { addr: base.addr + f!.offset, t: f!.type };
      }
    }
    return this.fail("Atama/adres alma için değişken benzeri bir ifade (lvalue) gerekir.", "lvalue", e.line);
  }

  /** Değer okuma: diziler ilk elemanın adresine dönüşür. */
  evalRV(e: Expr): RV {
    this.curLine = e.line || this.curLine;
    switch (e.k) {
      case "num":
        if (e.dbl) return { t: T_DOUBLE, v: e.v };
        return { t: this.litType(e), v: e.v };
      case "chr":
        return { t: T_INT, v: e.v };
      case "null":
        return { t: ptrTo(T_VOID), v: 0 };
      case "str":
        return { t: ptrTo(T_CHAR), v: this.internString(e.v) };
      case "id":
      case "idx":
      case "mem": {
        const lv = this.evalLV(e);
        return this.fromLV(lv, e.line);
      }
      case "un": {
        if (e.op === "*") return this.fromLV(this.evalLV(e), e.line);
        if (e.op === "&") {
          const lv = this.evalLV(e.e);
          return { t: ptrTo(lv.t), v: lv.addr };
        }
        const x = this.evalRV(e.e);
        if (e.op === "!") return { t: T_INT, v: x.v === 0 ? 1 : 0 };
        const rt = x.t.k === "int" || x.t.k === "float" ? this.usual(x.t, T_INT) : T_LONG;
        if (e.op === "-") return { t: rt, v: this.wrap(-x.v, rt) };
        if (e.op === "~") return { t: rt, v: this.wrap(~x.v, rt) };
        return { t: rt, v: x.v };
      }
      case "incdec": {
        this.checkConst(e.e);
        const lv = this.evalLV(e.e);
        const old = this.load(lv.addr, lv.t);
        const step = lv.t.k === "ptr" ? this.types.sizeOf((lv.t as { to: CType }).to) : 1;
        const nv = this.wrap(e.op === "++" ? old + step : old - step, lv.t);
        this.store(lv.addr, lv.t, nv);
        return { t: lv.t, v: e.prefix ? nv : old };
      }
      case "bin":
        return this.evalBin(e);
      case "assign":
        return this.evalAssign(e);
      case "cond":
        return this.truthy(this.evalRV(e.c)) ? this.evalRV(e.a) : this.evalRV(e.b);
      case "sizeofT":
        return { t: T_SIZE, v: this.types.sizeOf(e.t, e.line) };
      case "sizeofE":
        return { t: T_SIZE, v: this.types.sizeOf(this.staticType(e.e), e.line) };
      case "cast": {
        const x = this.evalRV(e.e);
        const r = this.convert(x, e.t, false);
        if (e.t.k === "ptr") this.noteHint(r.v, e.t);
        return r;
      }
      case "new": {
        const sz = this.types.sizeOf(e.t, e.line);
        const cnt = e.count ? this.evalRV(e.count).v : 1;
        const addr = this.mallocBlock(sz * cnt, false, e.t);
        if (addr === 0) this.fail("Bellek ayrılamadı (heap dolu).", "oom");
        if (e.init && !e.count) this.store(addr, e.t, this.convert(this.evalRV(e.init), e.t).v);
        return { t: ptrTo(e.t), v: addr };
      }
      case "call":
        return this.evalCall(e);
    }
  }

  litType(e: { v: number; uns?: boolean; lng?: boolean }): CType {
    if (e.uns) return e.lng || e.v > 4294967295 ? T_SIZE : T_UINT;
    if (e.lng || e.v > 2147483647) return T_LONG;
    return T_INT;
  }

  fromLV(lv: LV, line: number): RV {
    if (lv.t.k === "arr") return { t: ptrTo(lv.t.of), v: lv.addr };
    if (lv.t.k === "struct") this.fail("Yapı (struct) değeri burada doğrudan kullanılamaz; alanlarına erişin.", "type", line);
    return { t: lv.t, v: this.load(lv.addr, lv.t) };
  }

  evalBin(e: Extract<Expr, { k: "bin" }>): RV {
    const op = e.op;
    if (op === "&&") {
      const l = this.evalRV(e.l);
      if (l.v === 0) return { t: T_INT, v: 0 };
      return { t: T_INT, v: this.evalRV(e.r).v !== 0 ? 1 : 0 };
    }
    if (op === "||") {
      const l = this.evalRV(e.l);
      if (l.v !== 0) return { t: T_INT, v: 1 };
      return { t: T_INT, v: this.evalRV(e.r).v !== 0 ? 1 : 0 };
    }
    const a = this.evalRV(e.l);
    const b = this.evalRV(e.r);
    return this.binOp(op, a, b, e.line);
  }

  binOp(op: string, a: RV, b: RV, line: number): RV {
    const pa = a.t.k === "ptr";
    const pb = b.t.k === "ptr";
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      if (!pa && !pb && a.t.k === "int" && b.t.k === "int") {
        // işaretli/işaretsiz karışık karşılaştırma: C'deki olağan aritmetik dönüşümler
        const ct = this.usual(a.t, b.t);
        a = { t: ct, v: this.wrap(a.v, ct) };
        b = { t: ct, v: this.wrap(b.v, ct) };
      }
      const r =
        op === "==" ? a.v === b.v : op === "!=" ? a.v !== b.v : op === "<" ? a.v < b.v : op === ">" ? a.v > b.v : op === "<=" ? a.v <= b.v : a.v >= b.v;
      return { t: T_INT, v: r ? 1 : 0 };
    }
    if (pa || pb) {
      if ((op === "+" || op === "-") && pa && !pb) {
        const sz = this.types.sizeOf((a.t as { to: CType }).to) || 1;
        return { t: a.t, v: a.v + (op === "+" ? 1 : -1) * b.v * sz };
      }
      if (op === "+" && pb && !pa) {
        const sz = this.types.sizeOf((b.t as { to: CType }).to) || 1;
        return { t: b.t, v: b.v + a.v * sz };
      }
      if (op === "-" && pa && pb) {
        const sz = this.types.sizeOf((a.t as { to: CType }).to) || 1;
        return { t: T_LONG, v: Math.trunc((a.v - b.v) / sz) };
      }
      this.fail("Bu işlem pointer'lar üzerinde geçerli değil.", "type", line);
    }
    const rt = this.usual(a.t, b.t);
    let v: number;
    switch (op) {
      case "+": v = a.v + b.v; break;
      case "-": v = a.v - b.v; break;
      case "*": v = a.v * b.v; break;
      case "/":
        if (rt.k === "int") {
          if (b.v === 0) this.fail("Sıfıra bölme hatası (tamsayı bölmesi).", "div0", line);
          v = Math.trunc(a.v / b.v);
        } else v = a.v / b.v;
        break;
      case "%":
        if (b.v === 0) this.fail("Sıfıra bölme hatası (mod işlemi).", "div0", line);
        v = a.v % b.v;
        break;
      case "&": case "|": case "^": {
        const x = BigInt(Math.trunc(a.v));
        const y = BigInt(Math.trunc(b.v));
        v = Number(op === "&" ? x & y : op === "|" ? x | y : x ^ y);
        break;
      }
      case "<<": v = a.v * 2 ** b.v; break;
      case ">>": v = Math.floor(a.v / 2 ** b.v); break;
      default:
        return this.fail(`Desteklenmeyen işleç: ${op}`, "unsupported", line);
    }
    return { t: rt, v: this.wrap(v, rt) };
  }

  checkConst(target: Expr) {
    if (target.k === "id") {
      const sl = this.lookup(target.name);
      if (sl?.isConst) this.fail(`"${target.name}" const olarak tanımlandı: değeri değiştirilemez.`, "const", target.line);
    }
  }

  evalAssign(e: Extract<Expr, { k: "assign" }>): RV {
    this.checkConst(e.l);
    const lv = this.evalLV(e.l);
    if (lv.t.k === "struct") {
      if (e.op !== "=") this.fail("Yapılara bileşik atama uygulanamaz.", "type", e.line);
      const src = this.evalLV(e.r);
      this.copyBytes(lv.addr, src.addr, this.types.sizeOf(lv.t));
      return { t: lv.t, v: 0 };
    }
    if (lv.t.k === "arr") this.fail("Dizilere doğrudan atama yapılamaz (eleman eleman veya strcpy ile kopyalayın).", "type", e.line);
    let r = this.evalRV(e.r);
    if (e.op !== "=") {
      const cur: RV = { t: lv.t, v: this.load(lv.addr, lv.t) };
      r = this.binOp(e.op.slice(0, -1), cur, r, e.line);
    }
    const cv = this.convert(r, lv.t);
    this.store(lv.addr, lv.t, cv.v);
    if (lv.t.k === "ptr") this.noteHint(cv.v, lv.t);
    return cv;
  }

  // ---------------- çağrılar ----------------
  evalCall(e: Extract<Expr, { k: "call" }>): RV {
    const fn = this.funcs.get(e.name);
    if (fn) return this.callUser(fn, e);
    return this.callBuiltin(e);
  }

  callUser(fn: FuncDecl, e: { args: Expr[]; line: number }): RV {
    if (e.args.length !== fn.params.length)
      this.fail(`${fn.name}() ${fn.params.length} argüman bekliyor, ${e.args.length} verildi.`, "args", e.line);
    if (this.frames.length >= 60) this.fail("Çok derin özyineleme: yığın (stack) taştı.", "stack-overflow", e.line);
    // argümanları çağıranın bağlamında değerlendir
    const vals: ({ lv: LV } | { rv: RV })[] = fn.params.map((p, i) => {
      const a = e.args[i];
      if (p.isRef) return { lv: this.evalLV(a) };
      if (p.type.k === "struct") return { lv: this.evalLV(a) };
      return { rv: this.convert(this.evalRV(a), p.type) };
    });
    const savedSp = this.sp;
    const frame: Frame = { id: this.nextFrame++, fn: fn.name, callLine: e.line, scopes: [new Map()] };
    this.frames.push(frame);
    try {
      fn.params.forEach((p, i) => {
        const v = vals[i];
        if (p.isRef) {
          const slotType = ptrTo(p.type);
          const a = this.allocStack(8, 8, p.name, slotType, frame.id);
          this.rawWrite(a.addr, slotType, (v as { lv: LV }).lv.addr);
          frame.scopes[0].set(p.name, { name: p.name, type: p.type, addr: a.addr, allocId: a.id, isRef: true });
        } else {
          const size = this.types.sizeOf(p.type);
          const a = this.allocStack(size, Math.min(8, this.types.alignOf(p.type)), p.name, p.type, frame.id);
          if ("lv" in v) this.copyBytes(a.addr, v.lv.addr, size);
          else this.rawWrite(a.addr, p.type, v.rv.v);
          frame.scopes[0].set(p.name, { name: p.name, type: p.type, addr: a.addr, allocId: a.id, isRef: false });
          if (p.type.k === "ptr" && "rv" in v) this.noteHint(v.rv.v, p.type);
        }
      });
      this.snap(fn.line, "call", `${fn.name}() fonksiyonu çağrıldı`);
      const sig = this.execBlock(fn.body, false);
      let ret: RV = { t: fn.ret, v: 0 };
      if (sig && sig.k === "return" && sig.rv) ret = this.convert(sig.rv, fn.ret);
      if (fn.name === "main") this.finishMain(ret.v);
      return ret;
    } catch (err) {
      if (err instanceof CError && !this.errorCaptured) {
        this.errorCaptured = true;
        const info = { message: err.message, code: err.code, kind: err.kind, line: err.line };
        try {
          this.pendingWarnings = [];
          this.snapshots.push(this.errorSnapshot(info));
        } catch {
          /* yoksay */
        }
      }
      throw err;
    } finally {
      this.frames.pop();
      for (const a of this.allocs) if (a.frameId === frame.id) {
        a.live = false;
        a.deadReason = "frame";
      }
      this.sp = savedSp;
    }
  }

  finishMain(code: number) {
    const leaks = this.allocs.filter((a) => a.kind === "heap" && a.live);
    if (leaks.length) {
      const bytes = leaks.reduce((s, a) => s + a.size, 0);
      this.pendingWarnings.push(`Bellek sızıntısı: ${leaks.length} blok (${bytes} bayt) free/delete ile serbest bırakılmadı.`);
    }
    this.snap(this.curLine, "end", `Program bitti (çıkış kodu ${code})`);
  }

  callBuiltin(e: Extract<Expr, { k: "call" }>): RV {
    const name = e.name;
    const arg = (i: number) => {
      if (i >= e.args.length) this.fail(`${name}() için eksik argüman.`, "args", e.line);
      return this.evalRV(e.args[i]);
    };
    const need = (n: number) => {
      if (e.args.length < n) this.fail(`${name}() için eksik argüman.`, "args", e.line);
    };
    switch (name) {
      case "printf": {
        need(1);
        const fmt = this.readCString(arg(0).v);
        const rest = e.args.slice(1).map((a) => this.evalRV(a));
        const s = this.formatPrintf(fmt, rest);
        this.emit(s);
        return { t: T_INT, v: s.length };
      }
      case "puts": {
        const s = this.readCString(arg(0).v) + "\n";
        this.emit(s);
        return { t: T_INT, v: s.length };
      }
      case "putchar": {
        const c = arg(0).v & 0xff;
        this.emit(String.fromCharCode(c));
        return { t: T_INT, v: c };
      }
      case "malloc": {
        const n = arg(0).v;
        const p = this.mallocBlock(n, false);
        return { t: ptrTo(T_VOID), v: p };
      }
      case "calloc": {
        const n = arg(0).v * arg(1).v;
        return { t: ptrTo(T_VOID), v: this.mallocBlock(n, true) };
      }
      case "free": {
        this.freeBlock(arg(0).v, "free()");
        return { t: T_VOID, v: 0 };
      }
      case "strlen": return { t: T_SIZE, v: this.readCString(arg(0).v).length };
      case "strcmp": {
        const a = this.readCString(arg(0).v);
        const b = this.readCString(arg(1).v);
        return { t: T_INT, v: a === b ? 0 : a < b ? -1 : 1 };
      }
      case "strcpy": {
        const dst = arg(0).v;
        const s = this.readCString(arg(1).v);
        for (let i = 0; i <= s.length; i++) this.store(dst + i, T_CHAR, i < s.length ? s.charCodeAt(i) : 0);
        return { t: ptrTo(T_CHAR), v: dst };
      }
      case "memset": {
        const dst = arg(0).v;
        const c = arg(1).v;
        const n = arg(2).v;
        for (let i = 0; i < n; i++) this.store(dst + i, T_CHAR, c);
        return { t: ptrTo(T_VOID), v: dst };
      }
      case "memcpy": {
        const dst = arg(0).v;
        const src = arg(1).v;
        const n = arg(2).v;
        if (n > 0) this.copyBytes(dst, src, n);
        return { t: ptrTo(T_VOID), v: dst };
      }
      case "abs": return { t: T_INT, v: Math.abs(arg(0).v) };
      case "exit": throw new ExitSignal(arg(0).v);
      case "scanf": case "gets": case "getchar": case "fgets":
        return this.fail("Bu ortamda klavyeden girdi (scanf/gets) desteklenmez; değerleri kodun içinde verin.", "unsupported", e.line);
    }
    return this.fail(`"${name}" fonksiyonu tanımlı değil.`, "undeclared", e.line);
  }

  emit(s: string) {
    if (this.out.length < 4000) this.out += s;
  }

  formatPrintf(fmt: string, args: RV[]): string {
    let out = "";
    let ai = 0;
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (c !== "%") {
        out += c;
        continue;
      }
      const m = /^%([-+ 0#]*)(\d+)?(?:\.(\d+))?(hh|h|ll|l|z|j|t|L)?([diuxXcsfFeEgGp%])/.exec(fmt.slice(i));
      if (!m) {
        out += c;
        continue;
      }
      i += m[0].length - 1;
      const [, flags, wS, pS, , conv] = m;
      if (conv === "%") {
        out += "%";
        continue;
      }
      const a = args[ai++];
      if (!a) this.fail("printf: biçim belirtecine karşılık gelen argüman yok.", "args");
      const w = wS ? parseInt(wS, 10) : 0;
      if (!this.silent) {
        if ("diuxXc".includes(conv) && a.t.k === "float") this.pendingWarnings.push(`printf: %${conv} bir tamsayı bekler ama ondalık (double) verildi. Gerçek derleyicide bu tanımsız davranıştır ve çöp değer yazar.`);
        if ("fFeEgG".includes(conv) && a.t.k !== "float") this.pendingWarnings.push(`printf: %${conv} ondalık (double) bekler ama tamsayı verildi. Gerçek derleyicide bu tanımsız davranıştır ve çöp değer yazar.`);
      }
      let s: string;
      switch (conv) {
        case "d": case "i": s = String(Math.trunc(a.v)); break;
        case "u": s = String(Math.trunc(a.v) >>> 0); break;
        case "x": s = (Math.trunc(a.v) >>> 0).toString(16); break;
        case "X": s = (Math.trunc(a.v) >>> 0).toString(16).toUpperCase(); break;
        case "c": s = String.fromCharCode(a.v & 0xff); break;
        case "s": s = this.readCString(a.v); if (pS !== undefined) s = s.slice(0, parseInt(pS, 10)); break;
        case "p": s = a.v === 0 ? "(nil)" : hex(a.v); break;
        case "f": case "F": s = a.v.toFixed(pS !== undefined ? parseInt(pS, 10) : 6); break;
        case "e": case "E": s = a.v.toExponential(pS !== undefined ? parseInt(pS, 10) : 6).replace(/e([+-])(\d)$/, "e$10$2"); break;
        default: s = fmtG(a.v);
      }
      if (flags.includes("+") && "diufFeEgG".includes(conv) && a.v >= 0) s = "+" + s;
      if (s.length < w) {
        if (flags.includes("-")) s = s.padEnd(w);
        else if (flags.includes("0") && "diuxXfFeEgG".includes(conv)) {
          const neg = s.startsWith("-") || s.startsWith("+");
          s = neg ? s[0] + s.slice(1).padStart(w - 1, "0") : s.padStart(w, "0");
        } else s = s.padStart(w);
      }
      out += s;
    }
    return out;
  }

  // ---------------- deyimler ----------------
  tick(line: number) {
    if (++this.ops > this.maxOps)
      throw new CError("Program çok uzun sürdü: büyük olasılıkla sonsuz döngü var (çıkış koşulu hiç sağlanmıyor).", line, "limit", "step-limit");
  }

  snap(line: number, kind: Snapshot["kind"], note: string, error?: Snapshot["error"]) {
    // adım sınırı: program çalışmaya devam eder, yalnızca görüntü almayı bırakırız (bitiş/hata görüntüsü hariç)
    if (this.snapshots.length >= this.maxSteps && kind !== "end" && kind !== "error") {
      this.truncated = true;
      this.pendingWarnings = [];
      return;
    }
    const warnings = this.pendingWarnings;
    this.pendingWarnings = [];
    const s: Snapshot = {
      step: this.snapshots.length,
      line,
      kind,
      note,
      frames: this.frames.map((f) => ({
        id: f.id,
        fn: f.fn,
        callLine: f.callLine,
        vars: f.scopes.flatMap((sc) => [...sc.values()].map((v) => this.varView(v))),
      })),
      globals: [...this.globals.values()].map((v) => this.varView(v)),
      heap: this.allocs.filter((a) => a.kind === "heap").map((a) => this.heapView(a)),
      out: this.out,
      warnings,
      error,
      mem: { stackTop: STACK_TOP, sp: this.sp, heapBase: HEAP_BASE, heapTop: this.heapTop, dataBase: DATA_BASE },
    };
    if (this.watchAst.length) {
      s.watch = {};
      for (const w of this.watchAst) s.watch[w.src] = this.evalWatch(w.e);
    }
    this.snapshots.push(s);
  }

  evalWatch(e: Expr): WatchValue {
    const savedLine = this.curLine;
    const savedWarn = this.pendingWarnings;
    this.silent = true;
    try {
      if (e.k === "num" && Number.isNaN(e.v)) return { text: "⚠ geçersiz ifade", error: true };
      const rv = this.evalRV(e);
      return { text: this.formatRV(rv), n: rv.v };
    } catch (err) {
      if (err instanceof CError && err.code === "undeclared") return { text: "henüz yok", pending: true };
      if (err instanceof CError) return { text: `⚠ ${err.message.split(".")[0]}`, error: true };
      throw err;
    } finally {
      this.silent = false;
      this.curLine = savedLine;
      this.pendingWarnings = savedWarn;
    }
  }

  formatRV(rv: RV): string {
    if (rv.t.k === "ptr") return rv.v === 0 ? "NULL" : hex(rv.v);
    if (rv.t.k === "float") return fmtDouble(rv.v);
    return String(rv.v);
  }

  execBlock(b: Stmt & { k: "block" }, newScope = true): Sig | undefined {
    const f = this.frame!;
    const savedSp = this.sp;
    if (newScope) f.scopes.push(new Map());
    const scope = f.scopes[f.scopes.length - 1];
    try {
      for (const s of b.body) {
        const sig = this.exec(s);
        if (sig) return sig;
      }
    } finally {
      if (newScope) {
        f.scopes.pop();
        for (const v of scope.values()) {
          const a = this.allocs.find((x) => x.id === v.allocId);
          if (a) {
            a.live = false;
            a.deadReason = "scope";
          }
        }
        this.sp = savedSp;
      }
    }
    return undefined;
  }

  describeExpr(e: Expr): string {
    switch (e.k) {
      case "assign": return "Atama yapılıyor";
      case "call": return `${e.name}() çağrılıyor`;
      case "incdec": return "Değer artırılıyor/azaltılıyor";
      default: return "İfade çalıştırılıyor";
    }
  }

  exec(s: Stmt): Sig | undefined {
    this.tick(s.line);
    this.curLine = s.line;
    switch (s.k) {
      case "decl": {
        this.snap(s.line, "stmt", `Bildirim: ${s.decls.map((d) => d.name).join(", ")}`);
        for (const d of s.decls) this.execDecl(d, s.line);
        return undefined;
      }
      case "expr":
        this.snap(s.line, "stmt", this.describeExpr(s.e));
        this.evalRV(s.e);
        return undefined;
      case "block":
        return this.execBlock(s);
      case "empty":
        return undefined;
      case "if": {
        this.snap(s.line, "stmt", "if koşulu denetleniyor");
        if (this.truthy(this.evalRV(s.c))) return this.exec(s.t);
        return s.f ? this.exec(s.f) : undefined;
      }
      case "while": {
        for (;;) {
          this.tick(s.line);
          this.snap(s.line, "stmt", "while koşulu denetleniyor");
          if (!this.truthy(this.evalRV(s.c))) return undefined;
          const sig = this.exec(s.body);
          if (sig?.k === "break") return undefined;
          if (sig?.k === "return") return sig;
        }
      }
      case "dowhile": {
        for (;;) {
          this.tick(s.line);
          const sig = this.exec(s.body);
          if (sig?.k === "break") return undefined;
          if (sig?.k === "return") return sig;
          this.snap(s.line, "stmt", "do-while koşulu denetleniyor");
          if (!this.truthy(this.evalRV(s.c))) return undefined;
        }
      }
      case "for": {
        const f = this.frame!;
        const savedSp = this.sp;
        f.scopes.push(new Map());
        const scope = f.scopes[f.scopes.length - 1];
        try {
          if (s.init) {
            if (s.init.k === "decl") {
              this.snap(s.line, "stmt", "for: başlangıç ifadesi");
              for (const d of s.init.decls) this.execDecl(d, s.line);
            } else if (s.init.k === "expr") {
              this.snap(s.line, "stmt", "for: başlangıç ifadesi");
              this.evalRV(s.init.e);
            }
          }
          for (;;) {
            this.tick(s.line);
            if (s.c) {
              this.snap(s.line, "stmt", "for: koşul denetleniyor");
              if (!this.truthy(this.evalRV(s.c))) return undefined;
            }
            const sig = this.exec(s.body);
            if (sig?.k === "break") return undefined;
            if (sig?.k === "return") return sig;
            if (s.step) {
              this.snap(s.line, "stmt", "for: artırma ifadesi");
              this.evalRV(s.step);
            }
          }
        } finally {
          f.scopes.pop();
          for (const v of scope.values()) {
            const a = this.allocs.find((x) => x.id === v.allocId);
            if (a) {
              a.live = false;
              a.deadReason = "scope";
            }
          }
          this.sp = savedSp;
        }
      }
      case "return": {
        this.snap(s.line, "return", "return: fonksiyondan dönülüyor");
        return { k: "return", rv: s.e ? this.evalRV(s.e) : undefined };
      }
      case "break":
        return { k: "break" };
      case "continue":
        return { k: "continue" };
      case "delete": {
        this.snap(s.line, "stmt", s.arr ? "delete[]: bellek serbest bırakılıyor" : "delete: bellek serbest bırakılıyor");
        this.freeBlock(this.evalRV(s.e).v, s.arr ? "delete[]" : "delete");
        return undefined;
      }
      case "cout": {
        this.snap(s.line, "stmt", "cout: ekrana yazdırılıyor");
        for (const it of s.items) {
          if (it === "endl") {
            this.emit("\n");
            continue;
          }
          if (it.k === "str") {
            this.emit(it.v);
            continue;
          }
          const rv = this.evalRV(it);
          const st = this.staticType(it);
          if (rv.t.k === "ptr" && (rv.t as { to: CType }).to === T_CHAR) this.emit(this.readCString(rv.v));
          else if (st.k === "int" && st.label === "char") this.emit(String.fromCharCode(rv.v & 0xff));
          else if (rv.t.k === "ptr") this.emit(rv.v === 0 ? "0" : hex(rv.v));
          else if (rv.t.k === "float") this.emit(fmtG(rv.v));
          else this.emit(String(rv.v));
        }
        return undefined;
      }
    }
  }

  execDecl(d: Declarator, line: number) {
    this.curLine = line;
    const slot = this.declare(d, line);
    const t = d.type;
    if (!d.init) return;
    if ("list" in d.init) {
      const list = d.init.list;
      if (t.k === "arr" || t.k === "struct") {
        this.zeroFill(slot.addr, t);
        const cur = { i: 0 };
        this.initAggregate(slot.addr, t, list, cur, line);
        if (cur.i < list.length) this.fail("Başlatıcı listesinde fazla eleman var.", "init", line);
      } else if (list.length >= 1) {
        const first = list[0];
        if ("list" in first) this.fail("Tek bir değişken için iç içe { } kullanılamaz.", "init", line);
        this.rawWrite(slot.addr, t, this.convert(this.evalRV(first), t).v);
      }
      return;
    }
    const ie = d.init;
    if (t.k === "arr" && ie.k === "str") {
      const n = t.n;
      for (let i = 0; i < n; i++) this.rawWrite(slot.addr + i, T_CHAR, i < ie.v.length ? ie.v.charCodeAt(i) : 0);
      return;
    }
    if (t.k === "struct") {
      const src = this.evalLV(ie);
      this.copyBytes(slot.addr, src.addr, this.types.sizeOf(t));
      return;
    }
    const rv = this.convert(this.evalRV(ie), t);
    this.rawWrite(slot.addr, t, rv.v);
    if (t.k === "ptr") this.noteHint(rv.v, t);
  }

  zeroFill(addr: number, t: CType) {
    const n = this.types.sizeOf(t);
    const sg = this.segFor(addr, n);
    if (!sg) return;
    sg.buf.fill(0, addr - sg.base, addr - sg.base + n);
    sg.init.fill(1, addr - sg.base, addr - sg.base + n);
  }

  /** C başlatıcı kuralları: iç içe { }, süslü parantez atlama (brace elision), eksik elemanlar sıfır. */
  initAggregate(addr: number, t: CType, list: Init[], cur: { i: number }, line: number) {
    if (t.k === "arr") {
      const esz = this.types.sizeOf(t.of);
      for (let i = 0; i < t.n; i++) this.initElem(addr + i * esz, t.of, list, cur, line);
    } else if (t.k === "struct") {
      const def = this.types.structs.get(t.name)!;
      for (const f of def.fields) this.initElem(addr + f.offset, f.type, list, cur, line);
    }
  }

  initElem(addr: number, t: CType, list: Init[], cur: { i: number }, line: number) {
    const item = list[cur.i];
    if (t.k === "arr" || t.k === "struct") {
      if (item === undefined) return; // zaten sıfırlandı
      if ("list" in item) {
        cur.i++;
        const sub = { i: 0 };
        this.initAggregate(addr, t, item.list, sub, line);
        if (sub.i < item.list.length) this.fail("Başlatıcı listesinde fazla eleman var.", "init", line);
      } else if (t.k === "arr" && t.of.k === "int" && t.of.label === "char" && "k" in item && item.k === "str") {
        cur.i++;
        for (let i = 0; i < t.n; i++) this.rawWrite(addr + i, T_CHAR, i < item.v.length ? item.v.charCodeAt(i) : 0);
      } else {
        this.initAggregate(addr, t, list, cur, line); // süslü parantez atlanmış
      }
      return;
    }
    if (item === undefined) return;
    cur.i++;
    const ex = "list" in item ? item.list[0] : item;
    if (!ex || "list" in ex) this.fail("Geçersiz başlatıcı.", "init", line);
    this.rawWrite(addr, t, this.convert(this.evalRV(ex as Expr), t).v);
  }

  flatElem(t: CType): CType {
    let c = t;
    while (c.k === "arr") c = c.of;
    return c;
  }

  // ---------------- görünümler ----------------
  ptrInfo(addr: number): PtrInfo {
    if (addr === 0) return { kind: "null", addr };
    const a = this.findAny(addr);
    if (!a) {
      // dizinin bir sonrası (one-past-end)
      const edge = this.allocs.find((x) => x.live && x.addr + x.size === addr);
      if (edge) return { kind: "alloc", addr, allocId: edge.id, offset: edge.size, target: `${edge.name ?? "blok"} (sonrası)` };
      return { kind: "wild", addr };
    }
    const off = addr - a.addr;
    if (!a.live) return { kind: "dangling", addr, allocId: a.id, offset: off };
    return { kind: "alloc", addr, allocId: a.id, offset: off, target: this.targetName(a, off) };
  }

  targetName(a: Alloc, off: number): string {
    const base = a.name ?? "öbek";
    const t = a.type ?? a.hint;
    if (!t) return off ? `${base}+${off}` : base;
    return base + this.pathAt(a.type ?? { k: "arr", of: t, n: Math.max(1, Math.floor(a.size / this.types.sizeOf(t))) }, off);
  }

  pathAt(t: CType, off: number): string {
    if (t.k === "arr") {
      const esz = this.types.sizeOf(t.of);
      const i = Math.floor(off / esz);
      return `[${i}]` + this.pathAt(t.of, off - i * esz);
    }
    if (t.k === "struct") {
      const def = this.types.structs.get(t.name);
      const f = def?.fields.slice().reverse().find((x) => x.offset <= off);
      if (f) return `.${f.name}` + this.pathAt(f.type, off - f.offset);
    }
    return off ? `+${off}` : "";
  }

  bytesHex(addr: number, n: number): string {
    const sg = this.segFor(addr, n);
    if (!sg) return "";
    const o = addr - sg.base;
    const out: string[] = [];
    for (let i = 0; i < n; i++) out.push(sg.init[o + i] ? sg.buf[o + i].toString(16).padStart(2, "0") : "??");
    return out.join(" ");
  }

  cellOf(addr: number, t: CType, label: string, dead = false): Cell {
    const size = this.types.sizeOf(t);
    const base: Cell = { label, addr, size, type: this.types.str(t), display: "?", state: "ok", bytes: this.bytesHex(addr, size) };
    if (!this.allInit(addr, size)) {
      return { ...base, display: "?", state: dead ? "dead" : "uninit" };
    }
    const raw = this.rawRead(addr, t);
    if (t.k === "ptr") {
      const info = this.ptrInfo(raw);
      return {
        ...base,
        display: raw === 0 ? "NULL" : hex(raw),
        state: dead ? "dead" : info.kind === "null" ? "null" : info.kind === "dangling" ? "dangling" : info.kind === "wild" ? "wild" : "ok",
        ptr: info,
      };
    }
    if (t.k === "float") return { ...base, display: fmtDouble(raw), state: dead ? "dead" : "ok" };
    if (t.k === "int" && t.label === "char") {
      const ch = raw === 0 ? "\\0" : raw === 10 ? "\\n" : raw === 9 ? "\\t" : raw >= 32 && raw < 127 ? String.fromCharCode(raw) : "";
      return { ...base, display: String(raw), sub: ch ? `'${ch}'` : undefined, state: dead ? "dead" : "ok" };
    }
    return { ...base, display: String(raw), state: dead ? "dead" : "ok" };
  }

  cellsOf(addr: number, t: CType, label: string, out: Cell[], dead: boolean, cap = 48) {
    if (out.length >= cap) return;
    if (t.k === "arr") {
      const esz = this.types.sizeOf(t.of);
      for (let i = 0; i < t.n && out.length < cap; i++) this.cellsOf(addr + i * esz, t.of, `${label}[${i}]`, out, dead, cap);
    } else if (t.k === "struct") {
      const def = this.types.structs.get(t.name);
      let end = 0;
      const pad = (from: number, to: number) => {
        if (to > from && out.length < cap)
          out.push({ label: `${label}.(dolgu)`, addr: addr + from, size: to - from, type: "padding", display: "dolgu", state: "pad", bytes: this.bytesHex(addr + from, to - from) });
      };
      for (const f of def?.fields ?? []) {
        pad(end, f.offset);
        this.cellsOf(addr + f.offset, f.type, `${label}.${f.name}`, out, dead, cap);
        end = f.offset + this.types.sizeOf(f.type);
      }
      pad(end, def?.size ?? end);
    } else out.push(this.cellOf(addr, t, label, dead));
  }

  countCells(t: CType): number {
    if (t.k === "arr") return t.n * this.countCells(t.of);
    if (t.k === "struct") return (this.types.structs.get(t.name)?.fields ?? []).reduce((s, f) => s + this.countCells(f.type), 0);
    return 1;
  }

  varView(v: VarSlot): VarView {
    const alloc = this.allocs.find((a) => a.id === v.allocId);
    const cells: Cell[] = [];
    const fullType = v.isRef ? ptrTo(v.type) : v.type;
    if (v.isRef) {
      const target = this.rawRead(v.addr, fullType);
      cells.push({
        label: v.name, addr: v.addr, size: 8, type: this.types.str(v.type) + " &",
        display: `= ${this.targetName(this.findAny(target) ?? { id: 0, addr: target, size: 0, kind: "stack", live: true }, target - (this.findAny(target)?.addr ?? target))}`,
        state: "ok", ptr: this.ptrInfo(target),
      });
    } else this.cellsOf(v.addr, v.type, v.name, cells, false);
    let summary: string | undefined;
    if (v.type.k === "arr" && v.type.of.k === "int" && v.type.of.label === "char") {
      let s = "";
      for (let i = 0; i < v.type.n; i++) {
        if (!this.allInit(v.addr + i, 1)) { s = ""; break; }
        const c = this.rawRead(v.addr + i, T_CHAR);
        if (c === 0) break;
        s += String.fromCharCode(c & 0xff);
      }
      summary = `"${s}"`;
    }
    return {
      id: v.allocId,
      name: v.name,
      type: v.isRef ? this.types.str(v.type) + " &" : this.types.str(v.type),
      addr: v.addr,
      size: alloc?.size ?? this.types.sizeOf(v.type),
      cells,
      summary,
      isRef: v.isRef || undefined,
      truncated: this.countCells(v.type) > 48 || undefined,
    };
  }

  heapView(a: Alloc): HeapView {
    const et: CType = a.hint ?? (a.size % 4 === 0 ? T_INT : T_CHAR);
    const esz = this.types.sizeOf(et);
    const n = Math.max(1, Math.floor(a.size / esz));
    const cells: Cell[] = [];
    for (let i = 0; i < n && cells.length < 48; i++) {
      this.cellsOf(a.addr + i * esz, et, `[${i}]`, cells, !a.live);
    }
    return {
      id: a.id,
      addr: a.addr,
      size: a.size,
      freed: !a.live,
      leaked: false,
      type: this.types.str(a.hint ?? et) + (n > 1 ? `[${n}]` : ""),
      cells,
    };
  }

  // ---------------- çalıştırma ----------------
  run(): RunResult {
    let exitCode: number | null = null;
    let error: RunResult["error"];
    try {
      for (const g of this.prog.globals) {
        this.curLine = g.line;
        this.execDecl(g, g.line);
      }
      const main = this.funcs.get("main");
      if (!main) throw new CError("main() fonksiyonu bulunamadı.", 1, "syntax");
      const r = this.callUser({ ...main, params: [] }, { args: [], line: main.line });
      exitCode = r.v;
    } catch (err) {
      if (err instanceof ExitSignal) exitCode = err.code;
      else if (err instanceof CError) {
        error = { message: err.message, code: err.code, kind: err.kind, line: err.line };
        if (!this.errorCaptured) {
          try {
            this.pendingWarnings = [];
            this.snapshots.push(this.errorSnapshot(error));
          } catch {
            /* yoksay */
          }
        }
      } else {
        // yorumlayıcı iç hatası (ör. RangeError): sayfayı çökertme, hata olarak bildir
        const msg = err instanceof Error ? err.message : String(err);
        error = { message: `Bu ifade yorumlayıcıda işlenemedi (${msg}).`, code: "internal", kind: "runtime", line: this.curLine };
        if (!this.errorCaptured) {
          try {
            this.pendingWarnings = [];
            this.snapshots.push(this.errorSnapshot(error));
          } catch {
            /* yoksay */
          }
        }
      }
    }
    const leaks = this.allocs.filter((a) => a.kind === "heap" && a.live).length;
    return { ok: !error, truncated: this.truncated || undefined, snapshots: this.snapshots, stdout: this.out, exitCode, error, leaks };
  }

  errorSnapshot(error: NonNullable<RunResult["error"]>): Snapshot {
    const prevMax = this.maxSteps;
    this.maxSteps = Infinity;
    const before = this.snapshots.length;
    try {
      this.snap(error.line, "error", error.message, error);
    } finally {
      this.maxSteps = prevMax;
    }
    return this.snapshots.splice(before, 1)[0];
  }
}

export function runProgram(src: string, opts: RunOptions = {}): RunResult {
  let prog: Program;
  try {
    prog = parseProgram(src);
  } catch (err) {
    if (err instanceof CError) {
      return { ok: false, snapshots: [], stdout: "", exitCode: null, error: { message: err.message, code: err.code, kind: err.kind, line: err.line }, leaks: 0 };
    }
    throw err;
  }
  return new Machine(prog, opts).run();
}
