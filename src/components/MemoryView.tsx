"use client";

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Cell, HeapView, Snapshot, VarView } from "@/lib/c";

const hex = (n: number) => "0x" + n.toString(16);

interface Props {
  snap: Snapshot;
  prev?: Snapshot;
  /** vurgulanacak değişken/hücre etiketleri (ör. "p", "a[2]") */
  highlight?: string[];
  /** değerleri gizlenecek ("?" gösterilecek) değişken/hücre etiketleri */
  mask?: string[];
}

function cellMap(s?: Snapshot): Map<number, string> {
  const m = new Map<number, string>();
  if (!s) return m;
  const add = (c: Cell) => m.set(c.addr, `${c.display}|${c.state}`);
  for (const f of s.frames) for (const v of f.vars) v.cells.forEach(add);
  for (const v of s.globals) v.cells.forEach(add);
  for (const h of s.heap) h.cells.forEach(add);
  return m;
}

interface Arrow {
  key: string;
  d: string;
  bad: boolean;
}

export function MemoryView({ snap, prev, highlight = [], mask = [] }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const before = useMemo(() => cellMap(prev), [prev]);
  const hl = useMemo(() => new Set(highlight), [highlight]);
  const mk = useMemo(() => new Set(mask), [mask]);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  const layout = useCallback(() => {
    const root = wrap.current;
    if (!root) return;
    const base = root.getBoundingClientRect();
    const out: Arrow[] = [];
    const srcs = root.querySelectorAll<HTMLElement>("[data-ptr-to]");
    srcs.forEach((src, i) => {
      const to = src.dataset.ptrTo!;
      const kind = src.dataset.ptrKind;
      if (kind === "null" || kind === "wild") return;
      let tgt: HTMLElement | null = null;
      const cands = root.querySelectorAll<HTMLElement>(`[data-addr="${to}"]`);
      tgt = cands.length ? cands[0] : null;
      if (!tgt) return;
      const a = src.getBoundingClientRect();
      const b = tgt.getBoundingClientRect();
      const sx = a.left + a.width / 2 - base.left;
      const tx = b.left + b.width / 2 - base.left;
      const sameRow = Math.abs(a.top - b.top) < a.height * 0.6;
      let d: string;
      if (src === tgt) {
        const x = a.right - base.left;
        const y = a.top + a.height / 2 - base.top;
        d = `M ${x} ${y} c 22 -2, 22 -26, 0 -26 c -22 0, -22 24, -2 26`;
      } else if (sameRow) {
        const sy = a.top - base.top;
        const h = 26 + Math.min(Math.abs(tx - sx) * 0.12, 30);
        d = `M ${sx} ${sy} C ${sx} ${sy - h}, ${tx} ${sy - h}, ${tx} ${b.top - base.top - 2}`;
      } else if (Math.abs(sx - tx) < 140) {
        // dikey olarak üst üste: sağ kenardan dışarı kıvrılıp hedefin sağ kenarına gir
        const sxr = a.right - base.left;
        const syr = a.top + a.height / 2 - base.top;
        const txr = b.right - base.left + 2;
        const tyr = b.top + b.height / 2 - base.top;
        const out = Math.max(sxr, txr) + 34;
        d = `M ${sxr} ${syr} C ${out} ${syr}, ${out} ${tyr}, ${txr} ${tyr}`;
      } else if (b.top > a.top) {
        const sy = a.bottom - base.top;
        const ty = b.top - base.top - 2;
        const dy = Math.max(30, (ty - sy) / 2);
        d = `M ${sx} ${sy} C ${sx} ${sy + dy}, ${tx} ${ty - dy}, ${tx} ${ty}`;
      } else {
        const sy = a.top - base.top;
        const ty = b.bottom - base.top + 2;
        const dy = Math.max(30, (sy - ty) / 2);
        d = `M ${sx} ${sy} C ${sx} ${sy - dy}, ${tx} ${ty + dy}, ${tx} ${ty}`;
      }
      out.push({ key: `${i}-${to}`, d, bad: kind === "dangling" });
    });
    setArrows((old) => (old.length === out.length && old.every((o, i) => o.d === out[i].d && o.bad === out[i].bad) ? old : out));
  }, []);

  useLayoutEffect(() => {
    layout();
  }, [snap, layout]);

  useLayoutEffect(() => {
    const root = wrap.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => layout());
    ro.observe(root);
    return () => ro.disconnect();
  }, [layout]);

  const frames = snap.frames;
  const hasGlobals = snap.globals.length > 0;
  const heap = snap.heap;

  return (
    <div ref={wrap} className="relative">
      <div className={`grid grid-cols-1 gap-3 md:items-start ${heap.length > 0 ? "md:grid-cols-2" : ""}`}>
        <div className="grid min-w-0 grid-cols-1 gap-3">
          <div className="flex items-baseline justify-between px-0.5 text-xs text-muted">
            <span className="font-semibold uppercase tracking-wide">Yığın (stack)</span>
            <span className="font-mono">sp = {hex(snap.mem.sp)}</span>
          </div>
          {hasGlobals && (
            <section className="mem-card" aria-label="Global değişkenler">
              <div className="mem-card-title">Global</div>
              {snap.globals.map((v) => (
                <VarRow key={v.id} v={v} before={before} hl={hl} mk={mk} />
              ))}
            </section>
          )}
          {frames.length === 0 && !hasGlobals && (
            <div className="mem-card text-sm text-muted">Henüz çalışan bir fonksiyon yok.</div>
          )}
          {frames.map((f, idx) => (
            <section key={f.id} className={`mem-card ${idx === frames.length - 1 ? "anim-pop" : ""}`} aria-label={`${f.fn} fonksiyonu`}>
              <div className="mem-card-title">
                <span className="font-mono normal-case">{f.fn}()</span>
                {f.callLine ? <span className="ml-2 normal-case opacity-70">satır {f.callLine}&apos;den çağrıldı</span> : null}
              </div>
              {f.vars.length === 0 && <div className="text-xs text-muted">Henüz yerel değişken yok</div>}
              {f.vars.map((v) => (
                <VarRow key={v.id} v={v} before={before} hl={hl} mk={mk} />
              ))}
            </section>
          ))}
        </div>
        <section className="mem-card border-dashed" aria-label="Öbek (heap)">
          <div className="mem-card-title flex items-baseline justify-between">
            <span>Öbek (heap)</span>
            <span className="font-mono normal-case tracking-normal opacity-80">{hex(snap.mem.heapBase)}…</span>
          </div>
          {heap.length === 0 && <div className="text-xs text-muted">Henüz malloc/new ile ayrılmış blok yok</div>}
          <div className="grid gap-2">
            {heap.map((h) => (
              <HeapBlock key={h.id} h={h} before={before} hl={hl} mk={mk} />
            ))}
          </div>
        </section>
      </div>

      <svg className="arrow-layer" width="100%" height="100%" aria-hidden="true">
        <defs>
          <marker id={`ah-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" />
          </marker>
        </defs>
        {arrows.map((a) => (
          <path key={a.key} d={a.d} className={a.bad ? "bad" : ""} markerEnd={`url(#ah-${uid})`} />
        ))}
      </svg>
    </div>
  );
}

function VarRow({ v, before, hl, mk }: { v: VarView; before: Map<number, string>; hl: Set<string>; mk: Set<string> }) {
  const isHl = hl.has(v.name);
  const isMk = mk.has(v.name);
  return (
    <div className="mem-row">
      <div className="mem-name">
        {v.name}
        <small>{v.type}</small>
      </div>
      <div className="min-w-0">
        <div className="mem-cells">
          {v.cells.map((c) => (
            <CellBox key={c.addr + c.label} c={c} name={v.name} before={before} hl={isHl || hl.has(c.label)} masked={isMk || mk.has(c.label)} />
          ))}
        </div>
        {v.summary && <div className="mt-1 font-mono text-xs text-muted">{v.summary}</div>}
        {v.truncated && <div className="mt-1 text-xs text-muted">… ilk 48 hücre gösteriliyor</div>}
      </div>
    </div>
  );
}

function HeapBlock({ h, before, hl, mk }: { h: HeapView; before: Map<number, string>; hl: Set<string>; mk: Set<string> }) {
  return (
    <div className={`rounded-lg border border-border p-2 ${h.freed ? "opacity-60" : "bg-surface-2/40"}`}>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="font-mono">{hex(h.addr)}</span>
        <span>· {h.size} bayt</span>
        <span className="font-mono">· {h.type}</span>
        {h.freed && <span className="chip chip-err">serbest bırakıldı</span>}
      </div>
      <div className="mem-cells">
        {h.cells.map((c) => (
          <CellBox key={c.addr + c.label} c={c} name="" before={before} hl={hl.has(c.label)} masked={mk.has(c.label)} />
        ))}
      </div>
    </div>
  );
}

function CellBox({ c: real, name, before, hl, masked }: { c: Cell; name: string; before: Map<number, string>; hl: boolean; masked?: boolean }) {
  // gizli hücre: değer ve gösterilen hedef saklanır, yalnızca yapı (kutu) görünür
  const c: Cell = masked ? { ...real, display: "?", sub: undefined, ptr: undefined, state: "uninit" } : real;
  const prev = before.get(c.addr);
  const changed = prev !== undefined && prev !== `${c.display}|${c.state}`;
  const idxLabel = name && c.label.startsWith(name) ? c.label.slice(name.length) : c.label;
  const cls = [
    "cell",
    c.state === "uninit" && "is-uninit",
    c.state === "null" && "is-null",
    (c.state === "dangling" || c.state === "wild") && "is-" + c.state,
    c.state === "dead" && "is-dead",
    c.state === "pad" && "is-pad",
    c.ptr && "is-ptr",
    changed && "is-changed",
    hl && "is-hl",
  ]
    .filter(Boolean)
    .join(" ");
  const ptrTarget = c.ptr && c.ptr.kind === "alloc" && c.ptr.target ? c.ptr.target : null;
  return (
    <div
      className={cls}
      style={{ minWidth: `${Math.min(6.2, 2.1 + c.size * 0.32)}rem` }}
      data-addr={c.addr}
      data-ptr-to={c.ptr ? c.ptr.addr : undefined}
      data-ptr-kind={c.ptr?.kind}
      title={`${c.type} ${c.label} @ ${hex(c.addr)}`}
    >
      <div className="v">
        {c.state === "pad" ? <span className="text-muted font-normal">dolgu</span> : c.display}
        {c.sub ? <span className="ml-1 text-xs font-normal text-muted">{c.sub}</span> : null}
      </div>
      {idxLabel ? <div className="l">{idxLabel}</div> : null}
      <span className="sr-only">
        {c.type} {c.label}: {c.display}
        {c.ptr?.kind === "alloc" && c.ptr.target ? `, ${c.ptr.target} değişkenini gösteriyor` : ""}
        {c.ptr?.kind === "dangling" ? ", serbest bırakılmış belleği gösteriyor" : ""}
        {c.ptr?.kind === "wild" ? ", geçersiz bir adresi gösteriyor" : ""}
      </span>
      {ptrTarget && <div className="l text-accent">→ {ptrTarget}</div>}
      {c.ptr?.kind === "dangling" && <div className="l text-err">dangling</div>}
      {c.ptr?.kind === "wild" && <div className="l text-err">geçersiz</div>}
      <div className="a">{hex(c.addr)}</div>
    </div>
  );
}
