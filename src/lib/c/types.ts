// C alt kümesi: tür sistemi ve AST tanımları

export type CType =
  | { k: "void" }
  | { k: "int"; size: 1 | 2 | 4 | 8; uns: boolean; label: string }
  | { k: "float"; size: 4 | 8; label: string }
  | { k: "ptr"; to: CType }
  | { k: "arr"; of: CType; n: number }
  | { k: "struct"; name: string };

export const T_VOID: CType = { k: "void" };
export const T_CHAR: CType = { k: "int", size: 1, uns: false, label: "char" };
export const T_BOOL: CType = { k: "int", size: 1, uns: true, label: "bool" };
export const T_SHORT: CType = { k: "int", size: 2, uns: false, label: "short" };
export const T_INT: CType = { k: "int", size: 4, uns: false, label: "int" };
export const T_UINT: CType = { k: "int", size: 4, uns: true, label: "unsigned int" };
export const T_LONG: CType = { k: "int", size: 8, uns: false, label: "long" };
export const T_SIZE: CType = { k: "int", size: 8, uns: true, label: "size_t" };
export const T_FLOAT: CType = { k: "float", size: 4, label: "float" };
export const T_DOUBLE: CType = { k: "float", size: 8, label: "double" };

export const ptrTo = (to: CType): CType => ({ k: "ptr", to });

export interface StructField {
  name: string;
  type: CType;
  offset: number;
}
export interface StructDef {
  name: string;
  fields: StructField[];
  size: number;
  align: number;
}

export class CError extends Error {
  constructor(
    message: string,
    public line: number,
    public kind: "syntax" | "runtime" | "unsupported" | "limit" = "runtime",
    public code?: string,
  ) {
    super(message);
  }
}

export class Types {
  structs = new Map<string, StructDef>();

  sizeOf(t: CType, line = 0): number {
    switch (t.k) {
      case "void":
        return 1;
      case "int":
      case "float":
        return t.size;
      case "ptr":
        return 8;
      case "arr":
        return t.n * this.sizeOf(t.of, line);
      case "struct": {
        const s = this.structs.get(t.name);
        if (!s) throw new CError(`Bilinmeyen yapı: ${t.name}`, line, "syntax");
        return s.size;
      }
    }
  }

  alignOf(t: CType, line = 0): number {
    switch (t.k) {
      case "void":
        return 1;
      case "int":
      case "float":
        return t.size;
      case "ptr":
        return 8;
      case "arr":
        return this.alignOf(t.of, line);
      case "struct": {
        const s = this.structs.get(t.name);
        if (!s) throw new CError(`Bilinmeyen yapı: ${t.name}`, line, "syntax");
        return s.align;
      }
    }
  }

  str(t: CType): string {
    switch (t.k) {
      case "void":
        return "void";
      case "int":
      case "float":
        return t.label;
      case "ptr": {
        const inner = this.str(t.to);
        return inner.endsWith("*") ? `${inner}*` : `${inner} *`;
      }
      case "arr": {
        const dims: number[] = [];
        let cur: CType = t;
        while (cur.k === "arr") {
          dims.push(cur.n);
          cur = cur.of;
        }
        return `${this.str(cur)}${dims.map((d) => `[${d}]`).join("")}`;
      }
      case "struct":
        return `struct ${t.name}`;
    }
  }
}

export const isInt = (t: CType): t is Extract<CType, { k: "int" }> => t.k === "int";
export const isFloat = (t: CType): t is Extract<CType, { k: "float" }> => t.k === "float";
export const isPtr = (t: CType): t is Extract<CType, { k: "ptr" }> => t.k === "ptr";
export const isArr = (t: CType): t is Extract<CType, { k: "arr" }> => t.k === "arr";
export const isScalar = (t: CType) => t.k === "int" || t.k === "float" || t.k === "ptr";

// ---------- AST ----------
export type Expr = { line: number } & (
  | { k: "num"; v: number; dbl: boolean; uns?: boolean; lng?: boolean }
  | { k: "chr"; v: number }
  | { k: "str"; v: string }
  | { k: "id"; name: string }
  | { k: "null" }
  | { k: "un"; op: "-" | "+" | "!" | "~" | "*" | "&"; e: Expr }
  | { k: "incdec"; op: "++" | "--"; prefix: boolean; e: Expr }
  | { k: "bin"; op: string; l: Expr; r: Expr }
  | { k: "assign"; op: string; l: Expr; r: Expr }
  | { k: "cond"; c: Expr; a: Expr; b: Expr }
  | { k: "call"; name: string; args: Expr[] }
  | { k: "idx"; e: Expr; i: Expr }
  | { k: "mem"; e: Expr; name: string; arrow: boolean }
  | { k: "sizeofT"; t: CType }
  | { k: "sizeofE"; e: Expr }
  | { k: "cast"; t: CType; e: Expr }
  | { k: "new"; t: CType; count?: Expr; init?: Expr }
);

export type Init = { list: Init[] } | Expr;

export interface Declarator {
  /** const olarak tanımlı (işaretçinin gösterdiği değil, değişkenin kendisi) */
  isConst?: boolean;
  name: string;
  type: CType;
  init?: Init;
  line: number;
}

export type Stmt = { line: number } & (
  | { k: "decl"; decls: Declarator[] }
  | { k: "expr"; e: Expr }
  | { k: "block"; body: Stmt[] }
  | { k: "if"; c: Expr; t: Stmt; f?: Stmt }
  | { k: "while"; c: Expr; body: Stmt }
  | { k: "dowhile"; c: Expr; body: Stmt }
  | { k: "for"; init?: Stmt; c?: Expr; step?: Expr; body: Stmt }
  | { k: "return"; e?: Expr }
  | { k: "break" }
  | { k: "continue" }
  | { k: "delete"; e: Expr; arr: boolean }
  | { k: "cout"; items: (Expr | "endl")[] }
  | { k: "empty" }
);

export interface Param {
  name: string;
  type: CType;
  isRef: boolean;
}

export interface FuncDecl {
  name: string;
  ret: CType;
  params: Param[];
  body: Stmt & { k: "block" };
  line: number;
}

export interface Program {
  types: Types;
  funcs: Map<string, FuncDecl>;
  globals: Declarator[];
  /** Kaynak sırasıyla üst düzey öğeler (global tanım sırası için) */
  source: string;
}
