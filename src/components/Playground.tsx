"use client";

import { useEffect, useState } from "react";
import { CodeEditor } from "./CodeEditor";
import { useDraft } from "@/lib/draft";
import { decodeShare, encodeShare } from "@/lib/share";
import { PresentButton } from "./PresentButton";
import { Visualizer } from "./Visualizer";
import { EXAMPLES } from "@/lib/examples";

export function Playground() {
  const [draft, setDraft] = useDraft("playground", EXAMPLES[0].code);
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [exId, setExId] = useState(EXAMPLES[0].id);
  const [watchText, setWatchText] = useState("");
  const [watch, setWatch] = useState<string[]>([]);

  const [copied, setCopied] = useState(false);

  // paylaşılan bağlantıdan (#k=...) gelen kodu yükle
  useEffect(() => {
    const shared = decodeShare(window.location.hash);
    if (shared) {
      queueMicrotask(() => {
        setDraft(shared.code);
        setCode(shared.code);
        setWatch(shared.watch);
        setWatchText(shared.watch.join(", "));
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const share = async () => {
    const w = watchText.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    const frag = `#k=${encodeShare(draft, w)}`;
    // önce adres çubuğuna yaz (pano izni verilmese de bağlantı oradan kopyalanabilir)
    window.history.replaceState(null, "", frag);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    try {
      await Promise.race([navigator.clipboard.writeText(`${window.location.origin}/atolye${frag}`), new Promise((_, rej) => setTimeout(rej, 1500))]);
    } catch {
      /* pano erişimi yok: bağlantı adres çubuğunda */
    }
  };

  const run = () => {
    setCode(draft);
    setWatch(
      watchText
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean),
    );
  };

  const pick = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id)!;
    setExId(id);
    setDraft(ex.code);
    setCode(ex.code);
  };

  return (
    <div className="grid grid-cols-1 gap-5">
      <section className="card min-w-0 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="ml-auto sm:order-last">
            <PresentButton />
          </span>
          <label htmlFor="ex" className="text-sm font-medium">
            Örnek
          </label>
          <select id="ex" className="input !w-auto min-w-0 flex-1 sm:flex-none" value={exId} onChange={(e) => pick(e.target.value)}>
            {EXAMPLES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </div>
        <CodeEditor id="src" label="C/C++ kodu" value={draft} onChange={setDraft} height="18rem" />
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            className="input font-mono text-sm"
            placeholder="İzlenecek ifadeler (ör: *p, a[1], p == &x)"
            value={watchText}
            onChange={(e) => setWatchText(e.target.value)}
            aria-label="İzlenecek ifadeler"
          />
          <button className="btn btn-primary sm:w-40" onClick={run}>
            ▶ Çalıştır
          </button>
          <button className="btn" onClick={share}>
            {copied ? "Bağlantı kopyalandı ✓" : "Bağlantıyı kopyala"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          C alt kümesi desteklenir: int/char/double, pointer, dizi, struct, fonksiyon, malloc/free, new/delete, printf/cout. Klavyeden girdi (scanf) yoktur.
        </p>
      </section>
      <Visualizer code={code} watch={watch} />
    </div>
  );
}
