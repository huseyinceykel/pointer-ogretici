"use client";

import { useState } from "react";
import type { Step } from "@/content/types";
import { checkCode, type CodeCheck } from "@/lib/exercise";
import { CodeEditor } from "./CodeEditor";
import { useDraft } from "@/lib/draft";
import { Rich } from "./Rich";
import { Visualizer } from "./Visualizer";

type CodeStep = Extract<Step, { kind: "code" }>;

export function CodeTaskView({ step, onPassed }: { step: CodeStep; onPassed: () => void }) {
  const [draft, setDraft, resetDraft] = useDraft(`code-${step.id}`, step.starter);
  const [res, setRes] = useState<CodeCheck | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);

  const run = () => {
    const r = checkCode(step, draft);
    setRes(r);
    setTries((t) => t + 1);
    if (r.ok) onPassed();
  };

  const studentErr = res?.tests.find((t) => t.error?.inStudent)?.error;

  return (
    <div className="grid gap-4">
      <ol className="prose-tr list-decimal pl-5">
        {step.task.map((t, i) => (
          <li key={i} className="mb-1.5">
            <Rich text={t} className="inline" />
          </li>
        ))}
      </ol>

      <CodeEditor id={`code-${step.id}`} label="Kodun" value={draft} onChange={setDraft} height="19rem" errorLine={studentErr?.line} />

      <details className="card px-3.5 py-2.5 text-sm">
        <summary className="cursor-pointer font-medium">Sınama programı (main) — örnek</summary>
        <p className="mt-2 text-xs text-muted">Kodun, aşağıdakine benzer sınama programlarıyla çalıştırılır. Ayrıca gizli sınamalar da vardır; yani yalnızca bu örneği geçmek yetmez.</p>
        <pre className="code-view mt-2 overflow-auto p-3 text-[0.82rem]">{step.tests[0].main}</pre>
        <p className="mt-2 text-xs text-muted">
          Beklenen çıktı: <code className="code-inline">{step.tests[0].expect.replace(/\n/g, " ⏎ ")}</code>
        </p>
      </details>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button className="btn btn-primary sm:w-52" onClick={run}>
          ▶ Çalıştır ve sına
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
        <button className="btn btn-ghost text-muted" onClick={() => resetDraft()}>
          Sıfırla
        </button>
      </div>

      {hint && (
        <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          <strong>İpucu:</strong> <Rich text={step.hint} className="inline" />
        </p>
      )}

      {res && (
        <div className="anim-pop grid gap-3 rounded-xl border border-border bg-surface-2/60 p-3.5 text-sm" role="status">
          <div className={`font-semibold ${res.ok ? "text-ok" : ""}`}>
            {res.ok ? "Harika! Tüm sınamalar geçti." : `${res.tests.filter((t) => t.ok).length}/${res.tests.length} sınama geçti`}
          </div>
          {res.rules.length > 0 && (
            <ul className="list-disc pl-5 text-warn">
              {res.rules.map((m, i) => (
                <li key={i}>
                  <Rich text={m} className="inline" />
                </li>
              ))}
            </ul>
          )}
          <ul className="grid gap-2">
            {res.tests.map((t, i) => (
              <li key={i} className={`rounded-lg border px-3 py-2 ${t.ok ? "border-ok/40 bg-ok-soft" : "border-err/40 bg-err-soft"}`}>
                <div className="flex items-center gap-2 font-medium">
                  <span aria-hidden="true">{t.ok ? "✓" : "✕"}</span>
                  <span>{i === 0 ? `Örnek: ${t.label}` : `Gizli sınama ${i}: ${t.label}`}</span>
                </div>
                {!t.ok && (
                  <div className="mt-1.5 grid gap-1 font-mono text-[0.8rem]">
                    {t.error ? (
                      <p className="font-sans text-[0.85rem]">
                        {t.error.inStudent ? <strong>Satır {t.error.line}: </strong> : <strong>Sınama programı çalışırken: </strong>}
                        {t.error.message}
                      </p>
                    ) : t.leak ? (
                      <p className="font-sans text-[0.85rem]">Bellek sızıntısı: program bittiğinde öbekte hâlâ serbest bırakılmamış bir blok kaldı. Aşağıdaki bellek görünümünde &quot;serbest bırakıldı&quot; yazmayan blokları ara; hangisini free/delete etmen gerektiğini bulursun.</p>
                    ) : (
                      <>
                        <div>
                          <span className="text-muted">beklenen: </span>
                          {t.expect.replace(/\n/g, " ⏎ ")}
                        </div>
                        <div>
                          <span className="text-muted">senin çıktın: </span>
                          {t.got ? t.got.replace(/\n/g, " ⏎ ") : "(boş)"}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {res && (
        <section aria-label="Programının belleği">
          <h3 className="mb-2 text-sm font-semibold text-muted">{res.ok ? "Programının belleği" : "Başarısız sınamanın belleği: nerede yanlış gittiğine bak"}</h3>
          <Visualizer code={res.showCode} initialStep={res.ok ? "end" : 0} compact />
        </section>
      )}

      {sol && (
        <section className="card p-3.5">
          <h3 className="mb-2 text-sm font-semibold">Örnek çözüm</h3>
          <pre className="code-view overflow-auto p-3 text-[0.84rem]">{step.solution}</pre>
        </section>
      )}
    </div>
  );
}
