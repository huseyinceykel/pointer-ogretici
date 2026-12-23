import { lex, type Tok } from "./lexer";
import {
  CError, Types, ptrTo,
  T_BOOL, T_CHAR, T_DOUBLE, T_FLOAT, T_INT, T_LONG, T_SHORT, T_SIZE, T_UINT, T_VOID,
  type CType, type Declarator, type Expr, type FuncDecl, type Init, type Param,
  type Program, type Stmt, type StructDef,
} from "./types";

const TYPE_WORDS = new Set([
  "int", "char", "double", "float", "void", "bool", "long", "short", "unsigned",
  "signed", "size_t", "struct", "const", "static", "volatile",
]);

const BIN_PREC: Record<string, number> = {
  "||": 1, "&&": 2, "|": 3, "^": 4, "&": 5, "==": 6, "!=": 6,
  "<": 7, ">": 7, "<=": 7, ">=": 7, "<<": 8, ">>": 8,
  "+": 9, "-": 9, "*": 10, "/": 10, "%": 10,
};
const ASSIGN_OPS = new Set(["=", "+=", "-=", "*=", "/=", "%="]);

class Parser {
  toks: Tok[];
  pos = 0;
  types = new Types();
  typedefs = new Map<string, CType>();
  funcs = new Map<string, FuncDecl>();
  globals: Declarator[] = [];
  sawConst = false;
  sawStatic = false;

  constructor(src: string) {
    this.toks = lex(src);
  }

  // ---- token yardımcıları ----
  get cur(): Tok {
    return this.toks[this.pos];
  }
  peek(o = 1): Tok {
    return this.toks[Math.min(this.pos + o, this.toks.length - 1)];
  }
  isP(v: string, t: Tok = this.cur) {
    return t.t === "p" && t.v === v;
  }
  isId(v: string, t: Tok = this.cur) {
    return t.t === "id" && t.v === v;
  }
  acceptP(v: string) {
    if (this.isP(v)) {
      this.pos++;
      return true;
    }
    return false;
  }
  expectP(v: string, ctx = "") {
    if (!this.acceptP(v)) {
      throw new CError(
        `'${v}' bekleniyordu${ctx ? ` (${ctx})` : ""}, bulunan: ${this.desc(this.cur)}`,
        this.cur.line,
        "syntax",
      );
    }
  }
  desc(t: Tok) {
    if (t.t === "eof") return "dosya sonu";
    if (t.t === "num") return String(t.v);
    if (t.t === "str") return `"${t.v}"`;
    if (t.t === "chr") return "karakter";
    return `'${t.v}'`;
  }
  ident(): string {
    const t = this.cur;
    if (t.t !== "id") throw new CError(`İsim bekleniyordu, bulunan: ${this.desc(t)}`, t.line, "syntax");
    this.pos++;
    return t.v;
  }

  // ---- türler ----
  isTypeStart(t: Tok = this.cur): boolean {
    if (t.t !== "id") return false;
    return TYPE_WORDS.has(t.v) || this.typedefs.has(t.v) || this.types.structs.has(t.v);
  }

  parseBaseType(): CType {
    this.sawConst = false;
    this.sawStatic = false;
    let uns = false;
    let sawSign = false;
    let longs = 0;
    let base: CType | null = null;
    for (;;) {
      const t = this.cur;
      if (t.t !== "id") break;
      const w = t.v;
      if (w === "const" || w === "static" || w === "volatile") {
        if (w === "const") this.sawConst = true;
        if (w === "static") this.sawStatic = true;
        this.pos++;
      } else if (w === "unsigned") {
        uns = true;
        sawSign = true;
        this.pos++;
      } else if (w === "signed") {
        sawSign = true;
        this.pos++;
      } else if (w === "long") {
        longs++;
        this.pos++;
      } else if (w === "short") {
        base = T_SHORT;
        this.pos++;
      } else if (w === "int") {
        if (!base) base = T_INT;
        this.pos++;
      } else if (w === "char") {
        base = T_CHAR;
        this.pos++;
      } else if (w === "double") {
        base = T_DOUBLE;
        this.pos++;
      } else if (w === "float") {
        base = T_FLOAT;
        this.pos++;
      } else if (w === "void") {
        base = T_VOID;
        this.pos++;
      } else if (w === "bool") {
        base = T_BOOL;
        this.pos++;
      } else if (w === "size_t") {
        base = T_SIZE;
        this.pos++;
      } else if (w === "struct") {
        this.pos++;
        const name = this.ident();
        base = { k: "struct", name };
      } else if (this.typedefs.has(w) && !base && longs === 0 && !sawSign) {
        base = this.typedefs.get(w)!;
        this.pos++;
      } else if (this.types.structs.has(w) && !base) {
        base = { k: "struct", name: w };
        this.pos++;
      } else break;
    }
    if (longs > 0) {
      if (base && base.k === "float") return T_DOUBLE; // long double ~ double
      base = T_LONG;
    }
    if (!base) {
      if (sawSign) base = T_INT;
      else throw new CError(`Tür bekleniyordu, bulunan: ${this.desc(this.cur)}`, this.cur.line, "syntax");
    }
    if (uns && base.k === "int") {
      base = { ...base, uns: true, label: base.label === "int" ? "unsigned int" : `unsigned ${base.label}` };
    }
    return base;
  }

  parseStars(base: CType): CType {
    let t = base;
    for (;;) {
      if (this.acceptP("*")) {
        while (this.isId("const")) this.pos++;
        t = ptrTo(t);
      } else break;
    }
    return t;
  }

  parseTypeName(): CType {
    return this.parseStars(this.parseBaseType());
  }

  // ---- program ----
  parseProgram(): Program {
    while (this.cur.t !== "eof") this.parseTopLevel();
    return { types: this.types, funcs: this.funcs, globals: this.globals, source: "" };
  }

  parseStructBody(name: string, line: number): StructDef {
    this.expectP("{");
    const def: StructDef = { name, fields: [], size: 0, align: 1 };
    // kendine işaretçi için geçici kayıt
    this.types.structs.set(name, def);
    let off = 0;
    while (!this.isP("}")) {
      const base = this.parseBaseType();
      do {
        const ty0 = this.parseStars(base);
        const fname = this.ident();
        const ty = this.parseArraySuffix(ty0);
        const al = this.types.alignOf(ty, line);
        const sz = this.types.sizeOf(ty, line);
        off = Math.ceil(off / al) * al;
        def.fields.push({ name: fname, type: ty, offset: off });
        off += sz;
        def.align = Math.max(def.align, al);
      } while (this.acceptP(","));
      this.expectP(";");
    }
    this.expectP("}");
    def.size = Math.max(1, Math.ceil(off / def.align) * def.align);
    return def;
  }

  parseTopLevel() {
    const line = this.cur.line;
    if (this.isId("typedef")) {
      this.pos++;
      let ty: CType;
      if (this.isId("struct") && (this.isP("{", this.peek(2)) || this.isP("{", this.peek(1)))) {
        this.pos++;
        let sname = "";
        if (this.cur.t === "id") sname = this.ident();
        const alias0 = sname || `__anon${this.types.structs.size}`;
        this.parseStructBody(alias0, line);
        ty = { k: "struct", name: alias0 };
      } else {
        ty = this.parseTypeName();
      }
      const ty2 = this.parseStars(ty);
      const alias = this.ident();
      this.typedefs.set(alias, ty2);
      this.expectP(";");
      return;
    }
    if (this.isId("struct") && this.cur.t === "id" && this.peek().t === "id" && this.isP("{", this.peek(2))) {
      this.pos++;
      const name = this.ident();
      this.parseStructBody(name, line);
      this.expectP(";");
      return;
    }
    if (this.isId("using")) {
      while (!this.isP(";")) this.pos++;
      this.pos++;
      return;
    }

    const base = this.parseBaseType();
    const ty0 = this.parseStars(base);
    const name = this.ident();
    if (this.isP("(")) {
      this.parseFunction(ty0, name, line);
      return;
    }
    // global değişken(ler)
    this.pos--; // isim geri
    this.parseDeclaratorsInto(base, this.globals, line);
    this.expectP(";");
  }

  parseFunction(ret: CType, name: string, line: number) {
    this.expectP("(");
    const params: Param[] = [];
    if (!this.isP(")")) {
      if (this.isId("void") && this.isP(")", this.peek())) {
        this.pos++;
      } else {
        do {
          const base = this.parseBaseType();
          let ty = this.parseStars(base);
          let isRef = false;
          if (this.acceptP("&")) isRef = true;
          const pname = this.cur.t === "id" ? this.ident() : `_p${params.length}`;
          if (this.acceptP("[")) {
            if (this.cur.t === "num") this.pos++;
            this.expectP("]");
            ty = ptrTo(ty); // dizi parametresi -> pointer
          }
          params.push({ name: pname, type: ty, isRef });
        } while (this.acceptP(","));
      }
    }
    this.expectP(")");
    if (this.acceptP(";")) return; // prototip
    const body = this.parseBlock();
    this.funcs.set(name, { name, ret, params, body, line });
  }

  // ---- bildirimler ----
  constEval(e: Expr): number {
    switch (e.k) {
      case "num":
      case "chr":
        return e.v;
      case "sizeofT":
        return this.types.sizeOf(e.t, e.line);
      case "bin": {
        const a = this.constEval(e.l);
        const b = this.constEval(e.r);
        switch (e.op) {
          case "+": return a + b;
          case "-": return a - b;
          case "*": return a * b;
          case "/": return Math.trunc(a / b);
          case "%": return a % b;
        }
        break;
      }
      case "un":
        if (e.op === "-") return -this.constEval(e.e);
        break;
    }
    throw new CError("Dizi boyutu sabit olmalı (bu ortamda değişken boyutlu dizi desteklenmez; malloc kullanın)", e.line, "unsupported");
  }

  parseArraySuffix(ty: CType): CType {
    const dims: (number | null)[] = [];
    while (this.acceptP("[")) {
      if (this.isP("]")) {
        dims.push(null);
      } else {
        dims.push(this.constEval(this.parseAssign()));
      }
      this.expectP("]");
    }
    let t = ty;
    for (let i = dims.length - 1; i >= 0; i--) {
      t = { k: "arr", of: t, n: dims[i] ?? -1 };
    }
    return t;
  }

  parseInit(): Init {
    if (this.acceptP("{")) {
      const list: Init[] = [];
      while (!this.isP("}")) {
        list.push(this.parseInit());
        if (!this.acceptP(",")) break;
      }
      this.expectP("}");
      return { list };
    }
    return this.parseAssign();
  }

  parseDeclaratorsInto(base: CType, into: Declarator[], line: number) {
    const baseConst = this.sawConst;
    do {
      const ty0 = this.parseStars(base);
      const varConst = baseConst && ty0.k !== "ptr";
      const nameLine = this.cur.line;
      const name = this.ident();
      let ty = this.parseArraySuffix(ty0);
      let init: Init | undefined;
      if (this.acceptP("=")) init = this.parseInit();
      else if (this.isP("(") && ty.k !== "arr") {
        // C++ yapıcı sözdizimi: int x(5);
        this.pos++;
        init = this.parseAssign();
        this.expectP(")");
      }
      if (ty.k === "arr" && ty.n === -1) {
        if (init && "list" in init) ty = { ...ty, n: init.list.length };
        else if (init && "k" in init && init.k === "str") ty = { ...ty, n: init.v.length + 1 };
        else throw new CError("Dizi boyutu belirtilmeli", nameLine, "syntax");
      }
      into.push({ name, type: ty, init, line: nameLine || line, isConst: varConst && ty.k !== "arr" ? true : undefined });
    } while (this.acceptP(","));
  }

  // ---- deyimler ----
  parseBlock(): Stmt & { k: "block" } {
    const line = this.cur.line;
    this.expectP("{");
    const body: Stmt[] = [];
    while (!this.isP("}")) {
      if (this.cur.t === "eof") throw new CError("'}' eksik: blok kapatılmamış", line, "syntax");
      body.push(this.parseStmt());
    }
    this.pos++;
    return { k: "block", body, line };
  }

  parseDecl(): Stmt & { k: "decl" } {
    const line = this.cur.line;
    const base = this.parseBaseType();
    if (this.sawStatic) throw new CError("static yerel değişkenler bu ortamda desteklenmiyor (değeri fonksiyon çağrıları arasında korunmaz). Global değişken kullan.", line, "unsupported");
    const decls: Declarator[] = [];
    this.parseDeclaratorsInto(base, decls, line);
    return { k: "decl", decls, line };
  }

  parseStmt(): Stmt {
    const t = this.cur;
    const line = t.line;
    if (t.t === "p") {
      if (t.v === "{") return this.parseBlock();
      if (t.v === ";") {
        this.pos++;
        return { k: "empty", line };
      }
    }
    if (t.t === "id") {
      switch (t.v) {
        case "if": {
          this.pos++;
          this.expectP("(");
          const c = this.parseExpr();
          this.expectP(")");
          const th = this.parseStmt();
          let f: Stmt | undefined;
          if (this.isId("else")) {
            this.pos++;
            f = this.parseStmt();
          }
          return { k: "if", c, t: th, f, line };
        }
        case "while": {
          this.pos++;
          this.expectP("(");
          const c = this.parseExpr();
          this.expectP(")");
          return { k: "while", c, body: this.parseStmt(), line };
        }
        case "do": {
          this.pos++;
          const body = this.parseStmt();
          if (!this.isId("while")) throw new CError("do ... while bekleniyordu", this.cur.line, "syntax");
          this.pos++;
          this.expectP("(");
          const c = this.parseExpr();
          this.expectP(")");
          this.expectP(";");
          return { k: "dowhile", c, body, line };
        }
        case "for": {
          this.pos++;
          this.expectP("(");
          let init: Stmt | undefined;
          if (this.isP(";")) this.pos++;
          else if (this.isTypeStart()) {
            init = this.parseDecl();
            this.expectP(";");
          } else {
            const e = this.parseExpr();
            this.expectP(";");
            init = { k: "expr", e, line };
          }
          let c: Expr | undefined;
          if (!this.isP(";")) c = this.parseExpr();
          this.expectP(";");
          let step: Expr | undefined;
          if (!this.isP(")")) step = this.parseExpr();
          this.expectP(")");
          return { k: "for", init, c, step, body: this.parseStmt(), line };
        }
        case "return": {
          this.pos++;
          let e: Expr | undefined;
          if (!this.isP(";")) e = this.parseExpr();
          this.expectP(";");
          return { k: "return", e, line };
        }
        case "break":
          this.pos++;
          this.expectP(";");
          return { k: "break", line };
        case "continue":
          this.pos++;
          this.expectP(";");
          return { k: "continue", line };
        case "delete": {
          this.pos++;
          let arr = false;
          if (this.isP("[")) {
            this.pos++;
            this.expectP("]");
            arr = true;
          }
          const e = this.parseUnary();
          this.expectP(";");
          return { k: "delete", e, arr, line };
        }
        case "cout": {
          this.pos++;
          const items: (Expr | "endl")[] = [];
          while (this.acceptP("<<")) {
            if (this.isId("endl")) {
              this.pos++;
              items.push("endl");
            } else items.push(this.parseBin(9));
          }
          this.expectP(";");
          return { k: "cout", items, line };
        }
        case "switch":
        case "goto":
          throw new CError(`'${t.v}' bu sürümde desteklenmiyor`, line, "unsupported");
      }
      if (this.isTypeStart(t) && !(this.isP("(", this.peek()) && !TYPE_WORDS.has(t.v))) {
        const d = this.parseDecl();
        this.expectP(";", "bildirimin sonunda ';' unutulmuş olabilir");
        return d;
      }
    }
    const e = this.parseExpr();
    this.expectP(";", "satır sonunda ';' unutulmuş olabilir");
    return { k: "expr", e, line };
  }

  // ---- ifadeler ----
  parseExpr(): Expr {
    return this.parseAssign();
  }

  parseAssign(): Expr {
    const l = this.parseCond();
    const t = this.cur;
    if (t.t === "p" && ASSIGN_OPS.has(t.v)) {
      this.pos++;
      const r = this.parseAssign();
      return { k: "assign", op: t.v, l, r, line: t.line };
    }
    return l;
  }

  parseCond(): Expr {
    const c = this.parseBin(1);
    if (this.isP("?")) {
      const line = this.cur.line;
      this.pos++;
      const a = this.parseAssign();
      this.expectP(":");
      const b = this.parseCond();
      return { k: "cond", c, a, b, line };
    }
    return c;
  }

  parseBin(minPrec: number): Expr {
    let l = this.parseUnary();
    for (;;) {
      const t = this.cur;
      if (t.t !== "p") break;
      const p = BIN_PREC[t.v];
      if (p === undefined || p < minPrec) break;
      this.pos++;
      const r = this.parseBin(p + 1);
      l = { k: "bin", op: t.v, l, r, line: t.line };
    }
    return l;
  }

  parseUnary(): Expr {
    const t = this.cur;
    const line = t.line;
    if (t.t === "p") {
      switch (t.v) {
        case "-": case "+": case "!": case "~": case "*": case "&":
          this.pos++;
          return { k: "un", op: t.v, e: this.parseUnary(), line };
        case "++": case "--":
          this.pos++;
          return { k: "incdec", op: t.v, prefix: true, e: this.parseUnary(), line };
        case "(":
          if (this.isTypeStart(this.peek())) {
            this.pos++;
            const ty = this.parseTypeName();
            this.expectP(")");
            return { k: "cast", t: ty, e: this.parseUnary(), line };
          }
      }
    }
    if (t.t === "id") {
      if (t.v === "sizeof") {
        this.pos++;
        if (this.isP("(") && this.isTypeStart(this.peek())) {
          this.pos++;
          const ty = this.parseTypeName();
          this.expectP(")");
          return { k: "sizeofT", t: ty, line };
        }
        return { k: "sizeofE", e: this.parseUnary(), line };
      }
      if (t.v === "new") {
        this.pos++;
        const ty = this.parseTypeName();
        if (this.acceptP("[")) {
          const count = this.parseExpr();
          this.expectP("]");
          return { k: "new", t: ty, count, line };
        }
        if (this.acceptP("(")) {
          let init: Expr | undefined;
          if (!this.isP(")")) init = this.parseAssign();
          this.expectP(")");
          return { k: "new", t: ty, init, line };
        }
        return { k: "new", t: ty, line };
      }
    }
    return this.parsePostfix();
  }

  parsePostfix(): Expr {
    let e = this.parsePrimary();
    for (;;) {
      const t = this.cur;
      if (t.t !== "p") break;
      const line = t.line;
      if (t.v === "[") {
        this.pos++;
        const i = this.parseExpr();
        this.expectP("]");
        e = { k: "idx", e, i, line };
      } else if (t.v === "." || t.v === "->") {
        this.pos++;
        const name = this.ident();
        e = { k: "mem", e, name, arrow: t.v === "->", line };
      } else if (t.v === "++" || t.v === "--") {
        this.pos++;
        e = { k: "incdec", op: t.v, prefix: false, e, line };
      } else break;
    }
    return e;
  }

  parsePrimary(): Expr {
    const t = this.cur;
    const line = t.line;
    switch (t.t) {
      case "num":
        this.pos++;
        return { k: "num", v: t.v, dbl: t.dbl, uns: t.uns, lng: t.lng, line };
      case "chr":
        this.pos++;
        return { k: "chr", v: t.v, line };
      case "str": {
        let s = t.v;
        this.pos++;
        while (this.cur.t === "str") {
          s += this.cur.v;
          this.pos++;
        }
        return { k: "str", v: s, line };
      }
      case "id": {
        this.pos++;
        if (t.v === "NULL" || t.v === "nullptr") return { k: "null", line };
        if (t.v === "true") return { k: "num", v: 1, dbl: false, line };
        if (t.v === "false") return { k: "num", v: 0, dbl: false, line };
        if (this.isP("(")) {
          this.pos++;
          const args: Expr[] = [];
          if (!this.isP(")")) {
            do args.push(this.parseAssign());
            while (this.acceptP(","));
          }
          this.expectP(")");
          return { k: "call", name: t.v, args, line };
        }
        return { k: "id", name: t.v, line };
      }
      case "p":
        if (t.v === "(") {
          this.pos++;
          const e = this.parseExpr();
          this.expectP(")");
          return e;
        }
    }
    throw new CError(`Beklenmeyen ifade: ${this.desc(t)}`, line, "syntax");
  }
}

export function parseProgram(src: string): Program {
  const p = new Parser(src);
  const prog = p.parseProgram();
  prog.source = src;
  return prog;
}

/** Tek bir ifadeyi (izleme / watch) ayrıştırır. */
export function parseExpression(src: string, prog?: Program): Expr {
  const p = new Parser(src);
  if (prog) p.types = prog.types;
  const e = p.parseExpr();
  if (p.cur.t !== "eof") throw new CError(`İfade sonrasında beklenmeyen: ${p.desc(p.cur)}`, p.cur.line, "syntax");
  return e;
}

// kullanılmayan türler için sessiz referans (T_UINT dışa açık kalsın)
export const _unused = T_UINT;
