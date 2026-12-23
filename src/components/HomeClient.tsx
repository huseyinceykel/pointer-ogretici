"use client";

import Link from "next/link";
import { MODULES } from "@/content";
import { useAuth } from "./AuthContext";
import { useProgress } from "@/lib/progress";
import { misconceptionTally, moduleStats, overallStats, resumePoint } from "@/lib/stats";
import { MIS_BY_ID } from "@/content/misconceptions";
import type { MisId } from "@/content/types";

export function HomeClient() {
  const progress = useProgress();
  const { user, enabled } = useAuth();
  const overall = overallStats(progress);
  const resume = resumePoint(progress);
  const tally = misconceptionTally(progress).slice(0, 3);
  const resumeMod = resume ? MODULES.find((m) => m.slug === resume.slug) : null;

  return (
    <>
      <section className="card grid gap-3 p-4 sm:p-5" aria-label="İlerleme">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm text-muted">{user ? `Merhaba ${user.name?.split(" ")[0] ?? ""}` : "İlerlemen"}</div>
            <div className="text-2xl font-semibold tabular-nums">%{overall.pct}</div>
          </div>
          {resume && resumeMod ? (
            <Link href={`/modul/${resume.slug}?s=${resume.stepId}`} className="btn btn-primary">
              {resume.started ? "Kaldığın yerden devam et" : "Başla"} ›
            </Link>
          ) : (
            <span className="chip chip-ok">Tüm modüller tamamlandı</span>
          )}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={overall.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Genel ilerleme">
          <div className="h-full rounded-full bg-gradient-to-r from-accent to-ok transition-all" style={{ width: `${overall.pct}%` }} />
        </div>
        {resume && resumeMod && resume.started && <p className="text-sm text-muted">Sıradaki: Modül {resumeMod.n} · {resumeMod.title}</p>}
        {enabled && !user && (
          <p className="text-sm text-muted">
            İlerlemen şu an yalnızca bu cihazda saklanıyor.{" "}
            <Link href="/giris" className="text-accent underline">
              Giriş yap
            </Link>
            , telefondan bıraktığın yerden bilgisayarda devam et.
          </p>
        )}
        {tally.length > 0 && (
          <div className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
            <strong>Üzerinde çalışabileceğin konular:</strong>{" "}
            {tally.map(([id], k) => (
              <span key={id}>
                {k > 0 && " · "}
                <Link href={`/yanilgilar#${id}`} className="underline">
                  {MIS_BY_ID[id as MisId]?.wrong.replace(/`/g, "").slice(0, 48)}…
                </Link>
              </span>
            ))}
          </div>
        )}
      </section>

      {(!progress["t:pre"] || (!progress["t:post"] && overall.pct >= 70)) && (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-4" aria-label="Ön ve son test">
          <div className="min-w-0 text-sm">
            <div className="font-semibold">{!progress["t:pre"] ? "Başlamadan önce kısa bir ön test" : "Son testi çözme zamanı"}</div>
            <p className="text-muted">8 soru ve 6 ifade, yaklaşık 8 dakika. Ne kadar ilerlediğini görmen için.</p>
          </div>
          <Link href="/olcek" className="btn">
            {!progress["t:pre"] ? "Ön testi çöz" : "Son testi çöz"}
          </Link>
        </section>
      )}

      <section aria-labelledby="mods" className="grid gap-3">
        <h2 id="mods" className="text-lg font-semibold">
          Modüller
        </h2>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const s = moduleStats(progress, m);
            return (
              <li key={m.slug}>
                <Link href={`/modul/${m.slug}`} className="card card-link block h-full p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft font-mono text-sm font-bold text-accent">{m.n}</span>
                    {s.pct === 100 ? <span className="chip chip-ok">Tamamlandı</span> : m.optional ? <span className="chip">İsteğe bağlı</span> : s.done > 0 ? <span className="chip chip-accent">Devam ediyor</span> : null}
                  </div>
                  <div className="font-semibold">{m.title}</div>
                  <p className="mt-1 text-sm text-muted">{m.short}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                    <div className="h-full rounded-full bg-gradient-to-r from-accent to-ok" style={{ width: `${s.pct}%` }} />
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {s.done}/{s.total} adım
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted">Modüller ön koşul sırasıyla ilerler: bir modül anlaşılmadan sonrakine geçilmesi önerilmez. Ama sıra sende; istediğin yerden başlayabilirsin.</p>
      </section>
    </>
  );
}
