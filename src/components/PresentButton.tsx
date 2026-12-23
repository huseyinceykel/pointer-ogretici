"use client";

import { useEffect } from "react";
import { setPresent, usePresent } from "@/lib/present";

export function PresentButton() {
  const on = usePresent();

  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPresent(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [on]);

  if (on) {
    return (
      <button className="btn fixed right-3 top-3 z-50 !min-h-10 text-sm shadow-lg" onClick={() => setPresent(false)} aria-label="Sunum modundan çık">
        ✕ Sunum modundan çık (Esc)
      </button>
    );
  }
  return (
    <button className="btn btn-ghost text-sm" onClick={() => setPresent(true)} title="Derste projeksiyonla göstermek için büyük yazı ve klavye ile adımlama">
      ▣ Sunum modu
    </button>
  );
}
