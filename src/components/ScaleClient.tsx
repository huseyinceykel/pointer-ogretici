"use client";

import { useMemo, useState } from "react";
import { allExercises } from "@/content";
import type { Exercise } from "@/content/types";
import { resolveExercise } from "@/lib/exercise";
import { updateItem, useProgress } from "@/lib/progress";
import { CodeView } from "./CodeView";
import { Rich } from "./Rich";

// Paralel iki form: ön test (A) ve son test (B). Aynı kavramlar, farklı sorular. Geri bildirim verilmez.
const FORM_A = ["m1-e4", "m2-e1", "m2-e3", "m3-e2", "m3-e5", "m4-e1", "m5-e1", "m6-e2"];
const FORM_B = ["m1-e5", "m2-e6", "m2-e12", "m3-e4", "m3-e6", "m4-e5", "m5-e2", "m6-e5"];

const LIKERT: { id: string; text: string; reverse?: boolean; group: "kaygi" | "ozyeterlik" | "hata" }[] = [
  { id: "l1", text: "Pointer konusuna başlarken kaygılıyım.", reverse: true, group: "kaygi" },
  { id: "l2", text: "Bir pointer kodunu okuyup bellekte ne olduğunu kâğıda çizebilirim.", group: "ozyeterlik" },
  { id: "l3", text: "Kodum beklediğimi yapmadığında adım adım izleyerek (debugger/izleme) nedenini ararım.", group: "hata" },
  { id: "l4", text: "malloc/free ile dinamik bellek kullanan bir program yazabileceğime güveniyorum.", group: "ozyeterlik" },
  { id: "l5", text: "Pointer'ı sonraki derslerde (Veri Yapıları gibi) kullanabileceğime güveniyorum.", group: "ozyeterlik" },
  { id: "l6", text: "Pointer konusunu öğrenmek bana zor geliyor.", reverse: true, group: "kaygi" },
];

const SCALE = ["Hiç katılmıyorum", "Katılmıyorum", "Kararsızım", "Katılıyorum", "Tamamen katılıyorum"];

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function group(data: Record<string, number> | undefined, g: string) {
  if (!data) return null;
  const items = LIKERT.filter((l) => l.group === g && data[l.id] !== undefined);
  if (!items.length) return null;
  const vals = items.map((l) => (l.reverse ? 6 - data[l.id] : data[l.id]));
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1));

export function ScaleClient() {
  const progress = useProgress();
  const [kind, setKind] = useState<"pre" | "post" | null>(null);
  const [likert, setLikert] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [step, setStep] = useState<"likert" | "test">("likert");
  const [copied, setCopied] = useState(false);

  const pre = progress["t:pre"]?.data;
  const post = progress["t:post"]?.data;

  const exercises: Exercise[] = useMemo(() => {
    if (!kind) return [];
    const ids = kind === "pre" ? FORM_A : FORM_B;
    const all = allExercises();
    return ids.map((id) => all.find((e) => e.id === id)!).filter(Boolean);
  }, [kind]);

  const resolved = useMemo(() => exercises.map((e) => resolveExercise(e)), [exercises]);
  const orders = useMemo(
    () =>
      exercises.map((e) => {
        const idx = e.choices.map((_, i) => i);
        return idx.sort((a, b) => hashStr(`${e.id}:${a}`) - hashStr(`${e.id}:${b}`));
      }),
    [exercises],
  );

  const likertDone = LIKERT.every((l) => likert[l.id] !== undefined);
  const testDone = exercises.length > 0 && exercises.every((e) => answers[e.id] !== undefined);

  const save = () => {
    if (!kind) return;
    let score = 0;
    exercises.forEach((e, i) => {
      if (answers[e.id] === resolved[i].correct) score++;
    });
    updateItem(`t:${kind}`, () => ({ done: true, data: { ...likert, score, total: exercises.length } }));
    setKind(null);
    setLikert({});
    setAnswers({});
    setStep("likert");
  };

  if (kind) {
    return (
      <div className="grid grid-cols-1 gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{kind === "pre" ? "Ön test" : "Son test"}</h2>
          <button className="btn btn-ghost text-sm" onClick={() => setKind(null)}>
            Vazgeç
          </button>
        </div>

        {step === "likert" ? (
          <section className="card grid gap-5 p-4 sm:p-5">
            <p className="text-sm text-muted">Aşağıdaki ifadelere ne kadar katıldığını işaretle. Doğru ya da yanlış cevap yok; yalnızca şu anki durumunu yansıt.</p>
            {LIKERT.map((l) => (
              <fieldset key={l.id} className="grid gap-2">
                <legend className="mb-1 text-[0.95rem]">{l.text}</legend>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={l.text}>
                  {SCALE.map((label, k) => (
                    <button
                      key={k}
                      role="radio"
                      aria-checked={likert[l.id] === k + 1}
                      aria-label={`${k + 1}: ${label}`}
                      onClick={() => setLikert((s) => ({ ...s, [l.id]: k + 1 }))}
                      className={`min-h-11 rounded-lg border text-sm font-semibold ${likert[l.id] === k + 1 ? "border-accent bg-accent-soft text-accent" : "border-border-strong bg-surface"}`}
                    >
                      {k + 1}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-xs text-muted">
                  <span>{SCALE[0]}</span>
                  <span>{SCALE[4]}</span>
                </div>
              </fieldset>
            ))}
            <button className="btn btn-primary" disabled={!likertDone} onClick={() => setStep("test")}>
              Devam: sorulara geç ›
            </button>
          </section>
        ) : (
          <>
            <p className="text-sm text-muted">Bu sorularda geri bildirim verilmez: ne bildiğini görmek istiyoruz. Emin değilsen en olası olanı seç.</p>
            {exercises.map((e, qi) => (
              <section key={e.id} className="card grid min-w-0 gap-3 p-4">
                <div className="text-xs font-semibold text-muted">
                  Soru {qi + 1} / {exercises.length}
                </div>
                <Rich text={e.prompt} />
                {"code" in e && <CodeView code={e.code} line={e.type === "trace" ? e.at.line : undefined} maxHeight="14rem" />}
                <div role="radiogroup" aria-label="Şıklar" className="grid gap-2">
                  {orders[qi].map((ci) => (
                    <button
                      key={ci}
                      role="radio"
                      aria-checked={answers[e.id] === ci}
                      onClick={() => setAnswers((s) => ({ ...s, [e.id]: ci }))}
                      className={`min-h-12 w-full rounded-xl border px-4 py-2.5 text-left font-mono text-[0.92rem] ${answers[e.id] === ci ? "border-accent bg-accent-soft" : "border-border-strong bg-surface hover:bg-surface-2"}`}
                    >
                      {e.choices[ci].text}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <button className="btn btn-primary" disabled={!testDone} onClick={save}>
              Testi bitir ve kaydet
            </button>
          </>
        )}
      </div>
    );
  }

  const rows = [
    ["Test puanı", pre ? `${pre.score}/${pre.total}` : "—", post ? `${post.score}/${post.total}` : "—"],
    ["Kaygı (düşük iyi)", fmt(group(pre, "kaygi")), fmt(group(post, "kaygi"))],
    ["Öz yeterlik", fmt(group(pre, "ozyeterlik")), fmt(group(post, "ozyeterlik"))],
    ["Hata ayıklama alışkanlığı", fmt(group(pre, "hata")), fmt(group(post, "hata"))],
  ];

  return (
    <div className="grid grid-cols-1 gap-5">
      <section className="card grid gap-3 p-4 sm:p-5">
        <h2 className="font-semibold">Neden bir ön ve son test?</h2>
        <p className="text-sm text-muted">
          Hem ne öğrendiğini hem de pointer konusuna yönelik kaygı ve özgüvenindeki değişimi görmen için. 6 kısa ifade ve 8 soru; yaklaşık 8 dakika. Sonuçlar yalnızca sana gösterilir
          (giriş yaptıysan hesabında saklanır).
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className="btn btn-primary" onClick={() => setKind("pre")}>
            {pre ? "Ön testi yenile" : "Ön testi başlat"}
          </button>
          <button className="btn" onClick={() => setKind("post")}>
            {post ? "Son testi yenile" : "Son testi başlat"}
          </button>
        </div>
        <p className="text-xs text-muted">Öneri: ön testi başlamadan önce, son testi 5. modülden sonra çöz.</p>
      </section>

      {(pre || post) && (
        <section className="card overflow-hidden" aria-label="Sonuçlar">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3.5 py-2 font-semibold">Ölçüt</th>
                <th className="px-3.5 py-2 font-semibold">Ön</th>
                <th className="px-3.5 py-2 font-semibold">Son</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, a, b]) => (
                <tr key={name} className="border-t border-border">
                  <td className="px-3.5 py-2.5">{name}</td>
                  <td className="px-3.5 py-2.5 font-mono">{a}</td>
                  <td className="px-3.5 py-2.5 font-mono">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-border px-3.5 py-2 text-xs text-muted">Ölçek ortalamaları 1–5 arasındadır. Küçük bir örneklemde tek bir farka fazla anlam yükleme.</p>
          <div className="flex flex-col gap-2 border-t border-border px-3.5 py-3 sm:flex-row sm:items-center">
            <button
              className="btn text-sm"
              onClick={async () => {
                const text = ["Ölçüt\tÖn\tSon", ...rows.map((r) => r.join("\t"))].join("\n");
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                } catch {
                  window.prompt("Sonuçları kopyala:", text);
                }
              }}
            >
              {copied ? "Kopyalandı ✓" : "Sonuçlarımı kopyala"}
            </button>
            <span className="text-xs text-muted">İstersen araştırmacıyla paylaşmak için. Hiçbir şey kendiliğinden gönderilmez; kimlik bilgisi içermez.</span>
          </div>
        </section>
      )}
    </div>
  );
}
