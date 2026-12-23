"use client";

import { useSyncExternalStore } from "react";

/** Sunum modu: derste projeksiyonla gösterim için büyük yazı, gezinme çubukları gizli, klavye ile adımlama. */
export function setPresent(on: boolean) {
  if (on) document.documentElement.dataset.present = "1";
  else delete document.documentElement.dataset.present;
  window.dispatchEvent(new Event("presentchange"));
}

export function isPresenting() {
  return typeof document !== "undefined" && document.documentElement.dataset.present === "1";
}

export function usePresent(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("presentchange", cb);
      return () => window.removeEventListener("presentchange", cb);
    },
    isPresenting,
    () => false,
  );
}
