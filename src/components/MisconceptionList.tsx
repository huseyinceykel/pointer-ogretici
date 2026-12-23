"use client";

import Link from "next/link";
import { useState } from "react";
import { MISCONCEPTIONS } from "@/content/misconceptions";
import { MODULES } from "@/content";
import { useProgress } from "@/lib/progress";
import { misconceptionTally } from "@/lib/stats";
import { Rich } from "./Rich";
import { Visualizer } from "./Visualizer";

export function MisconceptionList() {
  const progress = useProgress();
  const tally = Object.fromEntries(misconceptionTally(progress));
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ol className="grid grid-cols-1 gap-3">
      {MISCONCEPTIONS.map((m, i) => {
        const mod = MODULES.find((x) => x.n === m.module);
        const n = tally[m.id] ?? 0;
        return (
          <li key={m.id} id={m.id} className="card scroll-mt-20 p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-soft font-mono text-xs font-bold text-accent">{i + 1}</span>
              {mod && (
                <Link href={`/modul/${mod.slug}`} className="chip relative hover:border-accent after:absolute after:-inset-2 after:content-['']">
                  Modül {mod.n}
                </Link>
              )}
              {n > 0 && <span className="chip chip-warn">{n} kez yanlış yaptın</span>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-err-soft px-3.5 py-3">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-err">Yanılgı</div>
                <Rich text={m.wrong} className="text-[0.95rem]" />
              </div>
              <div className="rounded-xl bg-ok-soft px-3.5 py-3">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-ok">Doğrusu</div>
                <Rich text={m.right} className="text-[0.95rem]" />
              </div>
            </div>
            <Rich text={m.explain} className="mt-3 text-[0.95rem]" />
            <button className="btn mt-3 w-full sm:w-auto" onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id}>
              {open === m.id ? "Karşı örneği gizle" : "Karşı örneği çalıştır"}
            </button>
            {open === m.id && (
              <div className="mt-3">
                <Visualizer code={m.code} compact />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
