"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Choice, Exercise } from "@/content/types";
import { MIS_BY_ID } from "@/content/misconceptions";
import { resolveExercise } from "@/lib/exercise";
import { recordAttempt, recordReview, useProgress } from "@/lib/progress";
import { CodeView } from "./CodeView";
import { Rich } from "./Rich";
import { Visualizer } from "./Visualizer";
import { MemoryView } from "./MemoryView";

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Her alıştırma için sabit (tekrarlanabilir) karıştırma; doğru şık hep aynı yerde olmasın. */
function shuffled<T>(arr: T[], seed: string): T[] {
  const a = arr.slice();
  let s = hashStr(seed) || 1;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Props {
  ex: Exercise;
  onSolved?: () => void;
  /** tekrar modu: doğru çözüm ustalık sayacını artırır */
  mode?: "learn" | "review";
}

export function ExerciseView({ ex, onSolved, mode = "learn" }: Props) {
  const resolved = useMemo(() => resolveExercise(ex), [ex]);
  const order = useMemo(() => shuffled(ex.choices.map((_, i) => i), ex.id), [ex]);
  const progress = useProgress();
  const before = progress[`e:${ex.id}`];

  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [showReplay, setShowReplay] = useState(false);

  const attempts = wrong.length;
  const revealed = !solved && attempts >= 3; // 3. yanlışta çözüm gösterilir
  const done = solved || revealed;

  const pick = (i: number) => {
    if (done || wrong.includes(i)) return;
    const c: Choice = ex.choices[i];
    const ok = i === resolved.correct;
    if (mode === "review" && ok) recordReview(ex.id);
    else recordAttempt(ex.id, ok, ok ? undefined : c.mis);
    if (ok) {
      setSolved(true);
      onSolved?.();
    } else {
      const next = [...wrong, i];
      setWrong(next);
      if (next.length >= 3) setShowReplay(true);
    }
  };

  const reset = () => {
    setWrong([]);
    setSolved(false);
    setShowReplay(false);
  };

  const lastWrong = wrong.length ? ex.choices[wrong[wrong.length - 1]] : null;
  const mis = lastWrong?.mis ? MIS_BY_ID[lastWrong.mis] : null;
  const why = lastWrong ? lastWrong.why ?? mis?.explain : null;

  return (
    <div className="grid gap-4">
      <Rich text={ex.prompt} className="text-[1.02rem]" />

      <CodeView code={resolved.shownCode} line={resolved.markLine} maxHeight="20rem" />
      {resolved.markLine && !done && (
        <p className="-mt-2 text-xs text-muted">▶ işaretli satır çalışmadan hemen önceki durum soruluyor.</p>
      )}

      <div role="radiogroup" aria-label="Şıklar" className="grid gap-2">
        {order.map((i, pos) => {
          const c = ex.choices[i];
          const isWrong = wrong.includes(i);
          const isRight = done && i === resolved.correct;
          return (
            <button
              key={i}
              role="radio"
              aria-checked={isRight}
              aria-disabled={done || isWrong}
              disabled={done || isWrong}
              onClick={() => pick(i)}
              className={`flex min-h-12 w-full items-center rounded-xl border px-3.5 py-2.5 text-left font-mono text-[0.92rem] transition-colors ${
                isRight
                  ? "border-ok bg-ok-soft text-ok"
                  : isWrong
                    ? "border-err bg-err-soft text-err line-through decoration-1"
                    : "border-border-strong bg-surface hover:bg-surface-2"
              } ${done && !isRight ? "opacity-60" : ""}`}
            >
              <span className="opt-letter" aria-hidden="true">{isRight ? "✓" : isWrong ? "✕" : String.fromCharCode(65 + pos)}</span>
              {isWrong && <span className="sr-only">(yanlış) </span>}
              {isRight && <span className="sr-only">(doğru cevap) </span>}
              <span className="min-w-0 flex-1 break-words">{c.text}</span>
            </button>
          );
        })}
      </div>

      {/* geri bildirim: 1. yanlış açıklama, 2. ipucu, 3. çözüm */}
      {!done && attempts > 0 && (
        <div className="anim-pop grid gap-2 rounded-xl border border-border bg-surface-2/60 p-3.5 text-sm" role="status">
          <div className="font-semibold">Henüz değil{attempts === 1 ? "" : ` (${attempts}. deneme)`}</div>
          {why && <Rich text={why} />}
          {mis && (
            <p className="text-xs text-muted">
              Olası kavram yanılgısı: <em>{mis.wrong.replace(/`/g, "")}</em> —{" "}
              <Link href={`/yanilgilar#${mis.id}`} className="text-accent underline">
                ayrıntı
              </Link>
            </p>
          )}
          {resolved.snap && ex.highlight && ex.highlight.length > 0 && (
            <details open className="rounded-lg border border-border bg-surface px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold text-muted">Bellek ipucu: ilgili hücreler vurgulandı (değerleri gizli)</summary>
              <div className="mt-2">
                <MemoryView snap={resolved.snap} highlight={ex.highlight} mask={ex.highlight} />
              </div>
            </details>
          )}
          {attempts >= 2 && (
            <p className="rounded-lg bg-warn-soft px-3 py-2 text-warn">
              <strong>İpucu:</strong> {ex.hint}
            </p>
          )}
          {attempts === 2 && <p className="text-xs text-muted">Bir yanlış daha yaparsan çözümü adım adım göstereceğim.</p>}
        </div>
      )}

      {done && (
        <div className="anim-pop grid gap-3 rounded-xl border border-border bg-surface-2/60 p-3.5 text-sm" role="status">
          <div className={`font-semibold ${solved ? "text-ok" : "text-warn"}`}>
            {solved ? (attempts === 0 ? "Doğru! İlk denemede." : "Doğru!") : "Doğru cevap yukarıda işaretlendi."}
          </div>
          <Rich text={ex.explain} />
          {!showReplay ? (
            <button className="btn w-full sm:w-auto" onClick={() => setShowReplay(true)}>
              Çalıştır ve bellekte gör
            </button>
          ) : (
            <div className="mt-1">
              <Visualizer code={resolved.replayCode} watch={resolved.watch} initialStep={resolved.replayStep} highlight={ex.highlight} compact />
            </div>
          )}
          <button className="btn btn-ghost w-fit text-xs text-muted" onClick={reset}>
            Tekrar dene
          </button>
        </div>
      )}

      {!done && before?.done && attempts === 0 && <p className="text-xs text-muted">✓ Bunu daha önce çözdün; istersen yeniden dene.</p>}
    </div>
  );
}
