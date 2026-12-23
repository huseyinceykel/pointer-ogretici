"use client";

import { useMemo, useState } from "react";
import type { Cell, Snapshot } from "@/lib/c";

const hex = (n: number) => "0x" + n.toString(16);

interface Row {
  key: string;
  cell: Cell;
  name: string;
}

function cellKey(c: Cell) {
  return c.addr;
}

function stateOf(s?: Snapshot) {
  const m = new Map<number, string>();
  if (!s) return m;
  const add = (c: Cell) => m.set(cellKey(c), `${c.display}|${c.bytes}`);
  s.frames.forEach((f) => f.vars.forEach((v) => v.cells.forEach(add)));
  s.globals.forEach((v) => v.cells.forEach(add));
  s.heap.forEach((h) => h.cells.forEach(add));
  return m;
}

/** Debugger / bellek penceresi biçiminde adres tablosu: adres, ham baytlar, ad, tür, değer. */
export function MemoryTable({ snap, prev, highlight = [] }: { snap: Snapshot; prev?: Snapshot; highlight?: string[] }) {
  const hl = new Set(highlight);
  const [focus, setFocus] = useState<number | null>(null);
  const before = useMemo(() => stateOf(prev), [prev]);

  const stackFrames = snap.frames.map((f) => ({
    f,
    // değişkenler yüksek adresten düşüğe; bir değişkenin kendi hücreleri (dizi/struct) artan adresle
    rows: f.vars
      .slice()
      .sort((a, b) => b.addr - a.addr)
      .flatMap((v) => v.cells.map<Row>((c) => ({ key: `${v.id}:${c.addr}`, cell: c, name: c.label }))),
  }));
  const globals = snap.globals.flatMap((v) => v.cells.map<Row>((c) => ({ key: `${v.id}:${c.addr}`, cell: c, name: c.label }))).sort((a, b) => a.cell.addr - b.cell.addr);

  const renderRow = (r: Row) => {
    const c = r.cell;
    const changed = before.has(c.addr) && before.get(c.addr) !== `${c.display}|${c.bytes}`;
    const isTarget = focus !== null && c.addr === focus;
    const isHl = hl.has(r.name) || hl.has(r.name.split(/[.[]/)[0]);
    const pad = c.state === "pad";
    return (
      <button
        key={r.key}
        type="button"
        onClick={() => setFocus(c.ptr && c.ptr.kind !== "null" ? (focus === c.ptr.addr ? null : c.ptr.addr) : null)}
        className={`grid w-full grid-cols-[5.3rem_1fr] gap-x-3 border-t border-border px-2.5 py-1.5 text-left first:border-t-0 ${
          isTarget ? "bg-accent-soft" : changed ? "bg-accent-soft/60" : ""
        } ${isHl ? "ring-2 ring-inset ring-accent" : ""} ${c.state === "dead" ? "opacity-55" : ""} ${c.ptr ? "cursor-pointer" : "cursor-default"}`}
        aria-label={`${r.name} ${c.type} ${c.display}`}
      >
        <span className={`font-mono text-xs leading-5 ${isTarget ? "font-semibold text-accent" : "text-muted"}`}>{hex(c.addr)}</span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className={`font-mono text-[0.84rem] font-semibold ${pad ? "text-muted italic" : ""}`}>{pad ? "(dolgu)" : r.name}</span>
            {!pad && <span className="font-mono text-xs text-muted">{c.type}</span>}
            <span
              className={`ml-auto font-mono text-[0.85rem] font-semibold ${
                c.state === "uninit" ? "text-muted" : c.state === "null" ? "text-warn" : c.state === "dangling" || c.state === "wild" ? "text-err" : ""
              }`}
            >
              {pad ? "—" : c.display}
              {c.sub ? <span className="ml-1 text-xs font-normal text-muted">{c.sub}</span> : null}
            </span>
          </span>
          <span className="flex flex-wrap items-baseline gap-x-2 font-mono text-xs text-muted">
            <span>{c.size} B</span>
            <span className="tracking-wide">{c.bytes}</span>
            {c.ptr?.kind === "alloc" && c.ptr.target && <span className="text-accent">→ {c.ptr.target}</span>}
            {c.ptr?.kind === "dangling" && <span className="text-err">→ serbest bırakılmış</span>}
            {c.ptr?.kind === "wild" && <span className="text-err">→ geçersiz adres</span>}
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className="grid gap-3 text-sm" aria-label="Bellek tablosu">
      <section className="overflow-hidden rounded-[var(--radius-sm)] border border-border bg-surface">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-border bg-surface-2/60 px-2.5 py-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Yığın (stack)</span>
          <span className="font-mono text-xs text-muted">yüksek adres ↓ düşük adres</span>
        </header>
        {stackFrames.length === 0 && <div className="px-2.5 py-2 text-xs text-muted">Henüz çalışan fonksiyon yok.</div>}
        {stackFrames.map(({ f, rows }) => (
          <div key={f.id}>
            <div className="border-y border-border bg-accent-soft/40 px-2.5 py-1 font-mono text-xs font-semibold text-accent first:border-t-0">
              {f.fn}() çerçevesi
            </div>
            {rows.length === 0 && <div className="px-2.5 py-1.5 text-xs text-muted">yerel değişken yok</div>}
            {rows.map(renderRow)}
          </div>
        ))}
        {stackFrames.length > 0 && (
          <div className="flex items-center justify-between border-t border-dashed border-border-strong px-2.5 py-1.5 font-mono text-xs text-muted">
            <span>sp → {hex(snap.mem.sp)}</span>
            <span>yığının tepesi</span>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-[var(--radius-sm)] border border-dashed border-border-strong bg-surface">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-border bg-surface-2/60 px-2.5 py-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Öbek (heap)</span>
          <span className="font-mono text-xs text-muted">düşük adres ↑ yüksek adres</span>
        </header>
        {snap.heap.length === 0 && <div className="px-2.5 py-2 text-xs text-muted">Henüz malloc/new ile ayrılmış blok yok.</div>}
        {snap.heap.map((h) => (
          <div key={h.id} className={h.freed ? "opacity-70" : ""}>
            <div className="flex flex-wrap items-center gap-x-2 border-y border-border bg-surface-2/50 px-2.5 py-1 font-mono text-xs text-muted first:border-t-0">
              <span>
                blok {hex(h.addr)} · {h.size} B
              </span>
              {h.freed && <span className="chip chip-err">serbest bırakıldı</span>}
            </div>
            {h.cells.map((c) => renderRow({ key: `${h.id}:${c.addr}`, cell: c, name: c.label }))}
          </div>
        ))}
      </section>

      {globals.length > 0 && (
        <section className="overflow-hidden rounded-[var(--radius-sm)] border border-border bg-surface">
          <header className="border-b border-border bg-surface-2/60 px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Global veri</header>
          {globals.map(renderRow)}
        </section>
      )}
      <p className="px-1 text-xs text-muted">Baytlar bellekteki sırayla (küçük-endian) onaltılık yazılır; <code className="code-inline">??</code> başlatılmamış bayttır. Bir pointer satırına dokunursan gösterdiği adres vurgulanır.</p>
    </div>
  );
}
