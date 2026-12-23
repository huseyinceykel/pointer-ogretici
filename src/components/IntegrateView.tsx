"use client";

import { useState } from "react";
import type { Step } from "@/content/types";
import { checkIntegration } from "@/lib/exercise";
import { CodeEditor } from "./CodeEditor";
import { useDraft } from "@/lib/draft";
import { Rich } from "./Rich";
import { Visualizer } from "./Visualizer";

type IntegrateStep = Extract<Step, { kind: "integrate" }>;

export function IntegrateView({ step, onPassed }: { step: IntegrateStep; onPassed: () => void }) {
  const [draft, setDraft] = useDraft(`integ-${step.id}-${step.title.length}`, step.starter);
  const [ran, setRan] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  const [drew, setDrew] = useState(false);

  const run = () => {
    const r = checkIntegration(draft, step.expectOut, step.must);
    setRan(draft);
    setMessages(r.messages);
    setTries((t) => t + 1);
    if (r.ok) {
      setOk(true);
      onPassed();
    } else setOk(false);
  };

  return (
    <div className="grid gap-4">
      <ol className="prose-tr list-decimal pl-5">
        {step.task.map((t, i) => (
          <li key={i} className="mb-1.5">
            <Rich text={t} className="inline" />
          </li>
        ))}
      </ol>

      <CodeEditor id="integ" label="Kodun" value={draft} onChange={setDraft} height="19rem" />

      <div className="flex flex-col gap-2 sm:flex-row">
        <button className="btn btn-primary sm:w-48" onClick={run}>
          ▶ Çalıştır ve denetle
        </button>
        <button className="btn" onClick={() => setHint((h) => !h)}>
          {hint ? "İpucunu gizle" : "İpucu"}
        </button>
        <button
          className="btn btn-ghost text-muted"
          onClick={() => {
            if (tries >= 2 || confirm("Çözümü şimdi görmek istediğine emin misin? Önce biraz daha denemeni öneririm.")) setSol(true);
          }}
        >
          Çözümü göster
        </button>
      </div>

      {hint && (
        <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          <strong>İpucu:</strong> <Rich text={step.hint} className="inline" />
        </p>
      )}

      {ran !== null && (
        <div className="anim-pop grid gap-2 rounded-xl border border-border bg-surface-2/60 p-3.5 text-sm" role="status">
          {ok ? (
            <p className="font-semibold text-ok">Harika! Çıktı doğru ve gereksinimler karşılandı.</p>
          ) : (
            <>
              <p className="font-semibold">Henüz tam değil</p>
              <ul className="list-disc pl-5">
                {messages.map((m, i) => (
                  <li key={i}>
                    <Rich text={m} className="inline" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {ok && (
        <label className="flex items-start gap-3 rounded-xl border border-border p-3.5 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--accent)]" checked={drew} onChange={(e) => setDrew(e.target.checked)} />
          <span>
            <strong>Şimdi sen çiz:</strong> bu program çalışırken bellek tablosunu (değişkenler, değerler, oklar) kâğıda çizdim. Gerçek tabloyu görmeye hazırım.
          </span>
        </label>
      )}

      {ran !== null && (!ok || drew) && (
        <section aria-label="Programının belleği">
          <h3 className="mb-2 text-sm font-semibold text-muted">Programının belleği</h3>
          <Visualizer code={ran} initialStep="end" compact />
        </section>
      )}
      {ran !== null && ok && !drew && <p className="text-sm text-muted">Gerçek bellek tablosunu görmek için önce yukarıdaki kutuyu işaretle: kâğıda çizmeden bakmak öğrenmeyi azaltır.</p>}

      {sol && (
        <section className="card p-3.5">
          <h3 className="mb-2 text-sm font-semibold">Örnek çözüm</h3>
          <pre className="code-view overflow-auto p-3 text-[0.84rem]">{step.solution}</pre>
        </section>
      )}
    </div>
  );
}
