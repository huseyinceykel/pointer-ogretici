"use client";

import { useEffect, useRef } from "react";

interface Props {
  code: string;
  /** çalışacak satır (1 tabanlı) */
  line?: number;
  errorLine?: number;
  /** blok başına satır numarasını gizle */
  noLines?: boolean;
  maxHeight?: string;
}

export function CodeView({ code, line, errorLine, noLines, maxHeight = "18rem" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const lines = code.replace(/\s+$/, "").split("\n");

  useEffect(() => {
    const box_ = box.current;
    const target = line ?? errorLine;
    if (!box_ || !target) return;
    const el = box_.querySelector<HTMLElement>(`[data-ln="${target}"]`);
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box_.scrollTop + 8) box_.scrollTo({ top: Math.max(0, top - 40), behavior: "smooth" });
    else if (bottom > box_.scrollTop + box_.clientHeight - 8) box_.scrollTo({ top: bottom - box_.clientHeight + 40, behavior: "smooth" });
  }, [line, errorLine]);

  return (
    <div ref={box} className="code-view relative" style={{ maxHeight }} role="region" aria-label="Kaynak kod" tabIndex={0}>
      <div className="py-1.5">
        {lines.map((text, i) => {
          const n = i + 1;
          const cls = ["code-line", n === line && "is-cur", n === errorLine && "is-err"].filter(Boolean).join(" ");
          return (
            <div key={n} data-ln={n} className={cls} aria-current={n === line ? "step" : undefined}>
              {!noLines && <span className="ln">{n}</span>}
              <pre>{text || " "}</pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}
