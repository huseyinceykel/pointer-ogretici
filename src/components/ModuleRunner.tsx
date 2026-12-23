"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MODULES, moduleBySlug } from "@/content";
import type { Step } from "@/content/types";
import { markStep, useProgress } from "@/lib/progress";
import { ExerciseView } from "./ExerciseView";
import { CodeTaskView } from "./CodeTaskView";
import { IntegrateView } from "./IntegrateView";
import { Rich } from "./Rich";
import { PresentButton } from "./PresentButton";
import { isPresenting } from "@/lib/present";
import { Visualizer } from "./Visualizer";
import { stepDone, stepLabel } from "@/lib/stats";

export function ModuleRunner({ slug }: { slug: string }) {
  const mod = moduleBySlug(slug)!;
  const progress = useProgress();
  const [i, setI] = useState(0);
  const [list, setList] = useState(false);
  const [finished, setFinished] = useState(false);
  const started = useRef(false);
  const top = useRef<HTMLDivElement>(null);

  // açılışta: ?s=adim varsa oraya, yoksa ilk tamamlanmamış adıma git
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const want = new URLSearchParams(window.location.search).get("s");
    let idx = want ? mod.steps.findIndex((s) => s.id === want) : -1;
    if (idx < 0) {
      const firstOpen = mod.steps.findIndex((s) => !stepDone(progress, slug, s));
      idx = firstOpen < 0 ? 0 : firstOpen;
    }
    setI(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (n: number) => {
    const t = Math.max(0, Math.min(mod.steps.length - 1, n));
    setI(t);
    setFinished(false);
    try {
      window.history.replaceState(null, "", `?s=${mod.steps[t].id}`);
    } catch {
      /* yoksay */
    }
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  // sunum modunda PageDown/PageUp ile adımlar arasında gezin (ok tuşları görselleştiriciyi ilerletir)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isPresenting()) return;
      if (e.key === "PageDown") {
        e.preventDefault();
        setI((x) => Math.min(mod.steps.length - 1, x + 1));
      } else if (e.key === "PageUp") {
        e.preventDefault();
        setI((x) => Math.max(0, x - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mod.steps.length]);

  const step = mod.steps[i];
  const total = mod.steps.length;
  const doneCount = mod.steps.filter((s) => stepDone(progress, slug, s)).length;
  const isLast = i === total - 1;
  const idxNext = MODULES.findIndex((m) => m.slug === slug) + 1;
  const nextMod = MODULES[idxNext];

  const next = () => {
    if (step.kind !== "exercise" && step.kind !== "integrate" && step.kind !== "code") markStep(slug, step.id);
    if (isLast) setFinished(true);
    else go(i + 1);
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div ref={top} className="scroll-mt-16" />
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <Link href="/" className="-my-3 inline-block py-3 hover:text-fg">
            Modüller
          </Link>
          <span aria-hidden="true">/</span>
          <span>Modül {mod.n}</span>
          {mod.optional && <span className="chip">isteğe bağlı</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{mod.title}</h1>
          <PresentButton />
        </div>
      </header>

      {/* ilerleme çubuğu + adım gezgini */}
      <div className="sticky top-14 z-20 -mx-4 border-b border-border bg-bg/90 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-2">
          <button className="btn btn-icon btn-ghost" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Önceki adım">
            ‹
          </button>
          <button className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 text-left" onClick={() => setList((l) => !l)} aria-expanded={list}>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{stepLabel(step)}</span>
              <span className="block text-xs text-muted">
                Adım {i + 1} / {total} · {doneCount} tamam
              </span>
            </span>
            <span aria-hidden="true" className="text-muted">
              {list ? "▴" : "▾"}
            </span>
          </button>
          <button className="btn btn-icon btn-ghost" onClick={() => go(i + 1)} disabled={isLast} aria-label="Sonraki adım">
            ›
          </button>
        </div>
        <div className="mt-1.5 flex gap-1" aria-hidden="true">
          {mod.steps.map((s, k) => (
            <button
              key={s.id}
              tabIndex={-1}
              onClick={() => go(k)}
              className={`relative h-1.5 flex-1 rounded-full after:absolute after:inset-x-0 after:-inset-y-3 after:content-[''] ${k === i ? "bg-accent" : stepDone(progress, slug, s) ? "bg-ok/70" : "bg-border-strong"}`}
            />
          ))}
        </div>
        {list && (
          <ul className="card absolute inset-x-4 top-full z-30 mt-1 max-h-[60dvh] overflow-auto p-1.5 shadow-lg sm:inset-x-6">
            {mod.steps.map((s, k) => (
              <li key={s.id}>
                <button
                  className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm ${k === i ? "bg-accent-soft text-accent" : "hover:bg-surface-2"}`}
                  onClick={() => {
                    setList(false);
                    go(k);
                  }}
                >
                  <span className={`grid h-5 w-5 flex-none place-items-center rounded-full text-[0.65rem] ${stepDone(progress, slug, s) ? "bg-ok text-white" : "border border-border-strong text-muted"}`}>
                    {stepDone(progress, slug, s) ? "✓" : k + 1}
                  </span>
                  <span className="truncate">{stepLabel(s)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {i === 0 && !finished && (
        <details className="card px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Bu modülün hedefleri</summary>
          <ul className="prose-tr mt-2">
            {mod.objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </details>
      )}

      <section key={step.id} className="card grid min-w-0 gap-4 p-4 sm:p-5" aria-live="polite">
        {finished ? (
          <Finish slug={slug} onBack={() => setFinished(false)} nextSlug={nextMod?.slug} nextTitle={nextMod?.title} />
        ) : (
          <StepBody slug={slug} step={step} />
        )}
      </section>

      {!finished && (
        <div className="flex items-center justify-between gap-3">
          <button className="btn" onClick={() => go(i - 1)} disabled={i === 0}>
            ‹ Geri
          </button>
          <button className="btn btn-primary min-w-40" onClick={next}>
            {isLast ? "Modülü bitir" : step.kind === "exercise" || step.kind === "integrate" || step.kind === "code" ? "Sonraki ›" : "Devam ›"}
          </button>
        </div>
      )}
    </div>
  );
}

function StepBody({ slug, step }: { slug: string; step: Step }) {
  switch (step.kind) {
    case "problem":
    case "concept":
      return (
        <>
          <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>
          {step.body.map((b, k) => (
            <Rich key={k} text={b} />
          ))}
          {step.kind === "problem" && step.code && <Visualizer code={step.code} />}
        </>
      );
    case "demo":
    case "example":
      return (
        <>
          <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>
          {step.body?.map((b, k) => <Rich key={k} text={b} />)}
          <Visualizer code={step.code} watch={step.watch} />
        </>
      );
    case "exercise":
      return (
        <>
          <div className="flex items-center gap-2">
            <span className="chip chip-accent">{step.phase === "activation" ? "Isınma" : "Alıştırma"}</span>
            <span className="text-xs text-muted">Önce tahmin et, sonra çalıştırıp gör</span>
          </div>
          <ExerciseView ex={step.ex} />
        </>
      );
    case "code":
      return (
        <>
          <div className="flex items-center gap-2">
            <span className="chip chip-accent">Kodlama</span>
            <span className="text-xs text-muted">Sen yaz, sistem sınasın</span>
          </div>
          <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>
          <CodeTaskView step={step} onPassed={() => markStep(slug, step.id)} />
        </>
      );
    case "integrate":
      return (
        <>
          <div className="flex items-center gap-2">
            <span className="chip chip-accent">Bütünleştirme</span>
          </div>
          <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>
          <IntegrateView step={step} onPassed={() => markStep(slug, step.id)} />
        </>
      );
  }
}

function Finish({ slug, nextSlug, nextTitle, onBack }: { slug: string; nextSlug?: string; nextTitle?: string; onBack: () => void }) {
  const progress = useProgress();
  const mod = moduleBySlug(slug)!;
  const exs = mod.steps.filter((s): s is Extract<Step, { kind: "exercise" }> => s.kind === "exercise");
  const solved = exs.filter((s) => progress[`e:${s.ex.id}`]?.done).length;
  const first = exs.filter((s) => progress[`e:${s.ex.id}`]?.firstTry).length;
  return (
    <div className="grid gap-4 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok-soft text-2xl text-ok" aria-hidden="true">
        ✓
      </div>
      <h2 className="text-xl font-semibold">Modül {mod.n} tamamlandı</h2>
      <p className="text-muted">
        {exs.length} alıştırmadan <strong className="text-fg">{solved}</strong> tanesini çözdün; <strong className="text-fg">{first}</strong> tanesini ilk denemede.
      </p>
      {solved < exs.length && <p className="text-sm text-muted">Çözmediğin alıştırmalar adım listesinde işaretsiz görünür; istediğinde geri dönebilirsin.</p>}
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        {nextSlug && (
          <Link href={`/modul/${nextSlug}`} className="btn btn-primary">
            Sonraki: {nextTitle} ›
          </Link>
        )}
        <Link href="/atolye" className="btn">
          Atölyede dene
        </Link>
        <Link href="/" className="btn">
          Modüllere dön
        </Link>
      </div>
      <button className="btn btn-ghost mx-auto w-fit text-xs text-muted" onClick={onBack}>
        Geri dön
      </button>
    </div>
  );
}
