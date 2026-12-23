import { CError } from "./types";

export type Tok =
  | { t: "id"; v: string; line: number }
  | { t: "num"; v: number; dbl: boolean; uns?: boolean; lng?: boolean; line: number }
  | { t: "chr"; v: number; line: number }
  | { t: "str"; v: string; line: number }
  | { t: "p"; v: string; line: number }
  | { t: "eof"; line: number };

const PUNCT = [
  "<<=", ">>=", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||",
  "+=", "-=", "*=", "/=", "%=", "::",
];

const ESC: Record<string, number> = {
  n: 10, t: 9, r: 13, "0": 0, "\\": 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11,
};

export function lex(src: string): Tok[] {
  const macros = new Map<string, string>();
  const out: Tok[] = [];
  lexInto(src, out, macros, 0, 1);
  const lastLine = out.length ? out[out.length - 1].line : 1;
  out.push({ t: "eof", line: lastLine });
  return out;
}

function lexInto(
  src: string,
  out: Tok[],
  macros: Map<string, string>,
  depth: number,
  startLine: number,
) {
  let i = 0;
  let line = startLine;
  const n = src.length;
  let lineStart = true;

  while (i < n) {
    const c = src[i];
    if (c === "\n") {
      line++;
      i++;
      lineStart = true;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r") {
      i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") line++;
        i++;
      }
      i += 2;
      continue;
    }
    if (c === "#" && lineStart) {
      let j = i;
      while (j < n && src[j] !== "\n") j++;
      const text = src.slice(i + 1, j).trim();
      const m = /^define\s+([A-Za-z_]\w*)\s+(.*)$/.exec(text);
      if (m) macros.set(m[1], m[2].replace(/\/\/.*$/, "").trim());
      i = j;
      continue;
    }
    lineStart = false;

    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1;
      while (j < n && /\w/.test(src[j])) j++;
      const word = src.slice(i, j);
      i = j;
      if (word === "std" && src[i] === ":" && src[i + 1] === ":") {
        i += 2; // std:: önekini at
        continue;
      }
      const mac = macros.get(word);
      if (mac !== undefined && depth < 4) {
        lexInto(mac, out, macros, depth + 1, line);
      } else {
        out.push({ t: "id", v: word, line });
      }
      continue;
    }

    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      let j = i;
      if (c === "0" && (src[i + 1] === "x" || src[i + 1] === "X")) {
        j = i + 2;
        while (j < n && /[0-9a-fA-F]/.test(src[j])) j++;
        out.push({ t: "num", v: parseInt(src.slice(i + 2, j), 16), dbl: false, line });
      } else {
        while (j < n && /[0-9]/.test(src[j])) j++;
        let dbl = false;
        if (src[j] === ".") {
          dbl = true;
          j++;
          while (j < n && /[0-9]/.test(src[j])) j++;
        }
        if ((src[j] === "e" || src[j] === "E") && /[-+0-9]/.test(src[j + 1] ?? "")) {
          dbl = true;
          j += 2;
          while (j < n && /[0-9]/.test(src[j])) j++;
        }
        out.push({ t: "num", v: parseFloat(src.slice(i, j)), dbl, line });
      }
      const sufStart = j;
      while (j < n && /[uUlLfF]/.test(src[j])) j++;
      const suf = src.slice(sufStart, j);
      const lastTok = out[out.length - 1];
      if (lastTok.t === "num") {
        if (/[uU]/.test(suf)) lastTok.uns = true;
        if (/[lL]/.test(suf)) lastTok.lng = true;
      }
      i = j;
      continue;
    }

    if (c === "'") {
      let j = i + 1;
      let v: number;
      if (src[j] === "\\") {
        v = ESC[src[j + 1]] ?? src.charCodeAt(j + 1);
        j += 2;
      } else {
        v = src.charCodeAt(j);
        j++;
      }
      if (src[j] !== "'") throw new CError("Karakter sabiti kapatılmamış", line, "syntax");
      out.push({ t: "chr", v, line });
      i = j + 1;
      continue;
    }

    if (c === '"') {
      let j = i + 1;
      let s = "";
      while (j < n && src[j] !== '"') {
        if (src[j] === "\n") throw new CError("Metin sabiti kapatılmamış", line, "syntax");
        if (src[j] === "\\") {
          s += String.fromCharCode(ESC[src[j + 1]] ?? src.charCodeAt(j + 1));
          j += 2;
        } else {
          s += src[j];
          j++;
        }
      }
      if (j >= n) throw new CError("Metin sabiti kapatılmamış", line, "syntax");
      out.push({ t: "str", v: s, line });
      i = j + 1;
      continue;
    }

    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    if (PUNCT.includes(three)) {
      out.push({ t: "p", v: three, line });
      i += 3;
    } else if (PUNCT.includes(two)) {
      out.push({ t: "p", v: two, line });
      i += 2;
    } else if ("+-*/%=<>!&|^~?:;,.(){}[]".includes(c)) {
      out.push({ t: "p", v: c, line });
      i++;
    } else {
      throw new CError(`Tanınmayan karakter: '${c}'`, line, "syntax");
    }
  }
}
