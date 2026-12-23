"use client";

import { useEffect, useMemo, useState } from "react";
import { runProgram } from "@/lib/c";
import { CodeView } from "./CodeView";
import { MemoryView } from "./MemoryView";
import { MemoryTable } from "./MemoryTable";
import { ErrorBoundary } from "./ErrorBoundary";
import { setMemView, useMemView } from "@/lib/viewpref";
import { isPresenting } from "@/lib/present";

interface Props {
  code: string;
  watch?: string[];
  /** başlangıç adımı; "end" = son adım */
  initialStep?: number | "end";
  highlight?: string[];
  /** alıştırmada belleği gizle */
  hideMemory?: boolean;
  /** satır içi kısa mod: daha küçük kod alanı */
  compact?: boolean;
}

const Icon = {
  first: <path d="M6 5v14M18 6l-9 6 9 6V6z" />,
  prev: <path d="M17 6l-9 6 9 6V6z" />,
  next: <path d="M7 6l9 6-9 6V6z" />,
  last: <path d="M18 5v14M6 6l9 6-9 6V6z" />,
  play: <path d="M8 5l11 7-11 7V5z" />,
  pause: <path d="M8 5v14M16 5v14" />,
};

function Ico({ d }: { d: keyof typeof Icon }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {Icon[d]}
    </svg>
  );
}

/** Bu ortam hatayı hemen gösterir; gerçek derleyicide çoğu zaman sessizce devam eder. Bunu öğrenciye açıkça söyleriz. */
const REAL_WORLD: Record<string, string> = {
  null: "GCC/Linux'ta genellikle \"Segmentation fault\", Windows'ta \"program çalışmayı durdurdu\" olarak görürsün. IDE'de debugger ile çalıştırırsan program tam bu satırda durur. Derleyici NULL'ı kendiliğinden yakalamaz; sorun çalışma anında ortaya çıkar.",
  wild: "Başlatılmamış pointer'daki çöp adres bazen geçerli bir yeri gösterir: program çökmek yerine sessizce yanlış çalışabilir. Bu yüzden davranış tanımsızdır (derleyiciye ve çalıştırmaya göre değişir). `-Wall` ile derlemek bu tür kullanımları çoğunlukla uyarır.",
  oob: "C dizi sınırlarını denetlemez. Gerçekte bu yazma komşu bir değişkeni bozabilir ve hiçbir hata göstermeden yanlış sonuç üretebilir. `-fsanitize=address` ile derleyip çalıştırırsan tam satırı söyler; debugger'da watch ile değişkenleri izlemek de sorunu bulmana yardımcı olur.",
  "dangling-heap": "free sonrası bellek çoğunlukla eski değerini korur; program \"çalışıyormuş\" gibi görünebilir ve hata ancak başka bir yerde patlar. AddressSanitizer (`-fsanitize=address`) bunu \"heap-use-after-free\" olarak yakalar.",
  "dangling-stack": "Fonksiyon bitince yığındaki alan başka çağrılarca yeniden kullanılır. Eski adres bazen hâlâ doğru değeri gösterir, bazen çöp. GCC çoğu zaman \"address of local variable returned\" uyarısı verir: uyarıları ciddiye al.",
  "double-free": "glibc'de program \"free(): double free detected\" mesajıyla sonlanır; başka sistemlerde bellek yöneticisi sessizce bozulabilir.",
  div0: "Tamsayı sıfıra bölme çoğu platformda \"Floating point exception\" ile programı sonlandırır. (Ondalık sayılarda ise sonuç sonsuz/NaN olur, program durmaz.)",
  "literal-write": "Metin sabitleri (\"abc\") salt okunur bellekte durur; yazmaya çalışmak Linux'ta segmentation fault verir. Değiştirmek istiyorsan `char s[] = \"abc\";` biçiminde dizi tanımla.",
  const: "Derleyici bunu derleme sırasında reddeder (\"assignment of read-only variable\"); program hiç çalışmaz.",
};

function VisualizerInner({ code, watch, initialStep = 0, highlight, hideMemory, compact }: Props) {
  const wkey = JSON.stringify(watch ?? []);
  const result = useMemo(() => runProgram(code, { watch: JSON.parse(wkey) as string[] }), [code, wkey]);
  const snaps = result.snapshots;
  const last = Math.max(0, snaps.length - 1);
  const start = initialStep === "end" ? last : Math.min(initialStep, last);
  const [idx, setIdx] = useState(start);
  const [playing, setPlaying] = useState(false);
  const view = useMemView();

  // kod/başlangıç adımı değişince sıfırla (render sırasında türetilmiş durum)
  const key = `${code}|${wkey}|${initialStep}`;
  const [prevKey, setPrevKey] = useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setIdx(start);
    setPlaying(false);
  }

  const isPlaying = playing && idx < last;

  // sunum modunda sayfa genelinde: → / Boşluk ileri, ← geri (yalnızca ilk görselleştirici dinler)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isPresenting()) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT")) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setPlaying(false);
        setIdx((i) => Math.min(last, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);
  useEffect(() => {
    if (!isPlaying) return;
    const t = setTimeout(() => setIdx((i) => Math.min(last, i + 1)), 750);
    return () => clearTimeout(t);
  }, [isPlaying, idx, last]);

  if (result.error && snaps.length === 0) {
    return (
      <div className="card p-4" role="alert">
        <div className="mb-1 flex items-center gap-2">
          <span className="chip chip-err">{result.error.kind === "syntax" ? "Sözdizimi hatası" : "Hata"}</span>
          <span className="text-sm text-muted">satır {result.error.line}</span>
        </div>
        <p className="text-sm">{result.error.message}</p>
        <div className="mt-3">
          <CodeView code={code} errorLine={result.error.line} maxHeight="14rem" />
        </div>
      </div>
    );
  }

  const snap = snaps[Math.min(idx, last)];
  const prev = idx > 0 ? snaps[idx - 1] : undefined;
  const isErr = snap.kind === "error";
  const atEnd = idx >= last;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { setIdx((i) => Math.min(last, i + 1)); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { setIdx((i) => Math.max(0, i - 1)); e.preventDefault(); }
  };

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" onKeyDown={onKey} tabIndex={-1} role="group" aria-label="Kod ve bellek görselleştirici. Sol ve sağ ok tuşlarıyla adım adım ilerleyebilirsin.">
      <div className="grid min-w-0 grid-cols-1 content-start gap-3">
        {result.error && !isErr && snaps.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-err/40 bg-err-soft px-3.5 py-2.5 text-sm text-err" role="alert">
            <span>
              Program hatayla bitiyor{result.error.line ? ` (satır ${result.error.line})` : ""}.
            </span>
            <button className="btn !min-h-9 !px-3 text-xs" onClick={() => { setPlaying(false); setIdx(last); }}>
              Hataya git
            </button>
          </div>
        )}
        <CodeView code={code} line={isErr ? undefined : snap.line} errorLine={isErr ? snap.line : undefined} maxHeight={compact ? "13rem" : "20rem"} />

        {/* kontroller: mobilde alta yapışık */}
        <div className="sticky bottom-[4.25rem] z-10 -mx-1 rounded-xl border border-border bg-surface/95 p-2 shadow-sm backdrop-blur md:bottom-2 lg:static lg:mx-0 lg:shadow-none">
          <div className="flex items-center gap-1.5">
            <button className="btn btn-icon" onClick={() => { setIdx(0); setPlaying(false); }} disabled={idx === 0} aria-label="Başa dön"><Ico d="first" /></button>
            <button className="btn btn-icon" onClick={() => { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }} disabled={idx === 0} aria-label="Bir adım geri"><Ico d="prev" /></button>
            <button className="btn btn-primary flex-1" onClick={() => { setPlaying(false); setIdx(atEnd ? 0 : idx + 1); }} aria-label="Bir adım ileri">
              <Ico d="next" /> {atEnd ? "Baştan" : "İleri"}
            </button>
            <button className="btn btn-icon" onClick={() => setPlaying((p) => !p)} disabled={atEnd} aria-label={isPlaying ? "Duraklat" : "Otomatik oynat"}><Ico d={isPlaying ? "pause" : "play"} /></button>
            <button className="btn btn-icon" onClick={() => { setIdx(last); setPlaying(false); }} disabled={atEnd} aria-label="Sona git"><Ico d="last" /></button>
          </div>
          <div className="mt-2 flex items-center gap-2 px-1">
            <input
              type="range"
              min={0}
              max={last}
              value={idx}
              onChange={(e) => { setIdx(Number(e.target.value)); setPlaying(false); }}
              className="h-11 flex-1 accent-[var(--accent)]"
              aria-label="Adım kaydırıcısı"
            />
            <span className="w-16 text-right font-mono text-xs text-muted">{idx + 1}/{snaps.length}</span>
          </div>
        </div>

        <div className="card px-3.5 py-2.5 text-sm" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${isErr ? "chip-err" : snap.kind === "end" ? "chip-ok" : "chip-accent"}`}>
              {isErr ? "Hata" : snap.kind === "end" ? "Bitti" : `Satır ${snap.line}`}
            </span>
            <span>{snap.note}</span>
          </div>
          {result.truncated && snap.kind !== "end" && (
            <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-[0.8rem] text-muted">
              Program çok uzun: yalnızca ilk {snaps.length - 1} adım gösteriliyor. Program sonuna kadar çalıştırıldı; &quot;Sona git&quot; ile son durumu görebilirsin.
            </p>
          )}
          {snap.warnings.map((w, i) => (
            <p key={i} className="mt-2 rounded-lg bg-warn-soft px-3 py-2 text-[0.85rem] text-warn">⚠ {w}</p>
          ))}
          {isErr && snap.error && (
            <div className="mt-2 grid gap-2">
              <p className="rounded-lg bg-err-soft px-3 py-2 text-[0.85rem] text-err" role="alert">{snap.error.message}</p>
              {REAL_WORLD[snap.error.code ?? ""] && (
                <details className="rounded-lg border border-border bg-surface px-3 py-2 text-[0.82rem]">
                  <summary className="cursor-pointer font-semibold text-muted">Gerçek derleyicide ne olurdu?</summary>
                  <p className="mt-1.5">{REAL_WORLD[snap.error.code ?? ""]}</p>
                </details>
              )}
            </div>
          )}
        </div>

        {snap.watch && Object.keys(snap.watch).length > 0 && (
          <div className="card px-3.5 py-2.5">
            <div className="mem-card-title">İzleme</div>
            <dl className="grid gap-1 text-sm">
              {Object.entries(snap.watch).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono text-[0.85rem]">{k}</dt>
                  <dd className={`font-mono text-[0.85rem] ${v.pending ? "text-muted" : "font-semibold"} ${v.error ? "text-err" : ""}`}>{v.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {(snap.out || compact === false) && (
          <div className="card px-3.5 py-2.5">
            <div className="mem-card-title">Ekran çıktısı</div>
            <pre className="min-h-5 whitespace-pre-wrap break-words font-mono text-[0.85rem]">{snap.out || " "}</pre>
          </div>
        )}
      </div>

      {!hideMemory && (
        <div className="min-w-0">
          <div className="mb-2 inline-flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs font-semibold" role="tablist" aria-label="Bellek görünümü">
            {([["map", "Şema"], ["table", "Bellek tablosu"]] as const).map(([v, label]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setMemView(v)}
                className={`min-h-11 rounded-md px-3 ${view === v ? "bg-surface shadow-sm" : "text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {view === "map" ? <MemoryView snap={snap} prev={prev} highlight={highlight} /> : <MemoryTable snap={snap} prev={prev} highlight={highlight} />}
        </div>
      )}
    </div>
  );
}

export function Visualizer(props: Props) {
  return (
    <ErrorBoundary resetKey={`${props.code}|${JSON.stringify(props.watch ?? [])}`}>
      <VisualizerInner {...props} />
    </ErrorBoundary>
  );
}
