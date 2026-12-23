"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Exercise, MisId } from "@/content/types";
import { MISCONCEPTIONS, MIS_BY_ID } from "@/content/misconceptions";
import { misconceptionTally, mixedReview, reviewQueue } from "@/lib/stats";
import { useProgress } from "@/lib/progress";
import { ExerciseView } from "./ExerciseView";

type Session = { title: string; items: Exercise[] };

export function ReviewClient() {
  const progress = useProgress();
  const [session, setSession] = useState<Session | null>(null);
  const [i, setI] = useState(0);
  const [solved, setSolved] = useState(false);

  const weak = reviewQueue(progress);
  const tally = Object.fromEntries(misconceptionTally(progress));
  const answered = Object.keys(progress).filter((k) => k.startsWith("e:")).length;

  const start = (title: string, items: Exercise[]) => {
    setSession({ title, items });
    setI(0);
    setSolved(false);
  };

  // ?y=m-copy bağlantısıyla doğrudan yanılgı oturumu başlat
  useEffect(() => {
    const y = new URLSearchParams(window.location.search).get("y");
    if (y && MIS_BY_ID[y as MisId]) {
      queueMicrotask(() => {
        const q = reviewQueue(progress, y);
        start(`Yanılgı: ${MIS_BY_ID[y as MisId].wrong.replace(/`/g, "")}`, q.length ? q.slice(0, 6) : mixedReview(4));
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (session) {
    const ex = session.items[i];
    const done = i >= session.items.length;
    return (
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{session.title}</h2>
          <button className="btn btn-ghost text-sm" onClick={() => setSession(null)}>
            Çık
          </button>
        </div>
        {done ? (
          <div className="card grid gap-3 p-5 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-ok-soft text-xl text-ok" aria-hidden="true">
              ✓
            </div>
            <p className="font-semibold">Tekrar tamamlandı</p>
            <p className="text-sm text-muted">Bir konuyu tekrarda iki kez doğru çözersen &quot;üzerinde çalışılacak&quot; listesinden çıkar.</p>
            <button className="btn btn-primary mx-auto" onClick={() => setSession(null)}>
              Tekrar menüsüne dön
            </button>
          </div>
        ) : (
          <>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(i / session.items.length) * 100}%` }} />
            </div>
            <div className="text-xs text-muted">
              Soru {i + 1} / {session.items.length}
            </div>
            <section key={ex.id} className="card min-w-0 p-4 sm:p-5">
              <ExerciseView ex={ex} mode="review" onSolved={() => setSolved(true)} />
            </section>
            <div className="flex justify-end">
              <button
                className="btn btn-primary min-w-40"
                onClick={() => {
                  setI(i + 1);
                  setSolved(false);
                }}
              >
                {solved ? "Sonraki ›" : "Atla ›"}
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const worked = MISCONCEPTIONS.filter((m) => (tally[m.id] ?? 0) > 0);

  return (
    <div className="grid grid-cols-1 gap-5">
      <section className="card grid gap-3 p-4 sm:p-5">
        <h2 className="font-semibold">Zayıf noktalarım</h2>
        {answered === 0 ? (
          <p className="text-sm text-muted">Henüz alıştırma çözmedin. Önce modüllerden birini çalış; sonra yanlış yaptığın konular burada tekrar için hazır olur.</p>
        ) : weak.length === 0 ? (
          <p className="text-sm text-muted">Şu an tekrar bekleyen soru yok. Harika! Yine de karışık bir tekrar yapabilirsin.</p>
        ) : (
          <p className="text-sm text-muted">
            <strong className="text-fg">{weak.length}</strong> soru tekrar bekliyor: yanlış yaptıklarından ve ilk denemede çözemediklerinden seçildi. Her soruyu tekrarda iki kez doğru çözersen listeden çıkar.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className="btn btn-primary" disabled={weak.length === 0} onClick={() => start("Zayıf noktalarım", weak.slice(0, 8))}>
            Zayıf noktalarımı tekrar et ({Math.min(8, weak.length)})
          </button>
          <button className="btn" onClick={() => start("Karışık tekrar", mixedReview(5))}>
            Karışık 5 soru
          </button>
        </div>
      </section>

      {worked.length > 0 && (
        <section className="grid gap-2" aria-labelledby="yan">
          <h2 id="yan" className="font-semibold">
            Yanılgıya göre çalış
          </h2>
          <ul className="grid gap-2">
            {worked.map((m) => (
              <li key={m.id} className="card flex flex-wrap items-center justify-between gap-2 p-3.5">
                <div className="min-w-0 text-sm">
                  <span className="chip chip-warn mr-2">{tally[m.id]} kez</span>
                  {m.wrong.replace(/`/g, "")}
                </div>
                <div className="flex gap-2">
                  <Link href={`/yanilgilar#${m.id}`} className="btn btn-ghost text-sm">
                    Açıklama
                  </Link>
                  <button
                    className="btn text-sm"
                    onClick={() => {
                      const q = reviewQueue(progress, m.id);
                      start(`Yanılgı: ${m.wrong.replace(/`/g, "")}`, q.length ? q.slice(0, 6) : mixedReview(4));
                    }}
                  >
                    Sorular
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
