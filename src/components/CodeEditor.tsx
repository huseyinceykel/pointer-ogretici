"use client";

import { useRef } from "react";

interface Props {
  value: string;
  onChange: (v: string) => void;
  id?: string;
  label: string;
  /** satır sayısına göre yükseklik (rem) */
  height?: string;
  errorLine?: number;
}

// Telefon klavyelerinde zor ulaşılan C simgeleri: [eklenecek metin, imleç geri kayması, düğme etiketi]
const SYMBOLS: [string, number, string][] = [
  ["*", 0, "*"],
  ["&", 0, "&"],
  ["->", 0, "->"],
  ["[]", 1, "[ ]"],
  ["{}", 1, "{ }"],
  ["()", 1, "( )"],
  [";", 0, ";"],
  ['""', 1, '" "'],
  ["=", 0, "="],
  ["<", 0, "<"],
  [">", 0, ">"],
  ["    ", 0, "⇥"],
];

export function CodeEditor({ value, onChange, id, label, height = "18rem", errorLine }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const escaped = useRef(false);
  const gutter = useRef<HTMLDivElement>(null);
  const lines = value.split("\n").length;

  const edit = (start: number, end: number, text: string, caretBack = 0) => {
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    const pos = start + text.length - caretBack;
    requestAnimationFrame(() => {
      const t = ta.current;
      if (!t) return;
      t.focus();
      t.selectionStart = t.selectionEnd = pos;
    });
  };

  const insert = (text: string, caretBack: number) => {
    const t = ta.current;
    if (!t) return;
    edit(t.selectionStart, t.selectionEnd, text, caretBack);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    if (e.key === "Escape") {
      escaped.current = true; // sonraki Tab editörden çıkar
      return;
    }
    if (e.key === "Tab" && escaped.current) {
      escaped.current = false;
      return; // varsayılan davranış: odak sonraki öğeye geçer
    }
    escaped.current = false;
    if (e.key === "Tab") {
      e.preventDefault();
      edit(t.selectionStart, t.selectionEnd, "    ");
    } else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      // otomatik girinti: önceki satırın girintisini koru, '{' sonrası 4 boşluk ekle
      const before = value.slice(0, t.selectionStart);
      const lineStart = before.lastIndexOf("\n") + 1;
      const cur = before.slice(lineStart);
      const indent = /^\s*/.exec(cur)![0];
      const extra = /\{\s*$/.test(cur) ? "    " : "";
      const after = value.slice(t.selectionEnd);
      if (extra && /^\s*\}/.test(after)) {
        e.preventDefault();
        edit(t.selectionStart, t.selectionEnd, `\n${indent}${extra}\n${indent}`, indent.length + 1);
      } else {
        e.preventDefault();
        edit(t.selectionStart, t.selectionEnd, `\n${indent}${extra}`);
      }
    }
  };

  return (
    <div className="grid gap-1.5">
      <div className="code-view relative flex overflow-hidden focus-within:border-accent" style={{ height }}>
        <div
          ref={gutter}
          aria-hidden="true"
          className="select-none overflow-hidden py-3 pl-2 pr-2 text-right font-mono text-[0.84rem] leading-[1.55] text-muted"
          style={{ minWidth: "2.6rem" }}
        >
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className={errorLine === i + 1 ? "font-bold text-err" : "opacity-70"}>
              {i + 1}
            </div>
          ))}
        </div>
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <textarea
          ref={ta}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="h-full min-w-0 flex-1 resize-none overflow-auto border-0 bg-transparent py-3 pr-3 font-mono text-[0.84rem] leading-[1.55] outline-none"
          style={{ tabSize: 4 }}
        />
      </div>
      <p className="sr-only">Editörde Tab tuşu girinti ekler. Odaktan çıkmak için önce Esc, sonra Tab tuşuna bas.</p>
      <div className="sticky bottom-[4.25rem] z-10 -mx-1 flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface/95 p-1 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 md:pb-1" role="toolbar" aria-label="Sık kullanılan simgeler">
        {SYMBOLS.map(([text, back, shown]) => (
          <button
            key={shown}
            type="button"
            onMouseDown={(e) => e.preventDefault() /* odağı textarea'dan alma */}
            onClick={() => insert(text, back)}
            className="btn !min-h-10 !min-w-10 flex-none !px-2.5 font-mono text-sm"
            aria-label={`${shown} ekle`}
          >
            {shown}
          </button>
        ))}
      </div>
    </div>
  );
}
