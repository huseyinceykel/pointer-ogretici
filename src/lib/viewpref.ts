"use client";

import { useSyncExternalStore } from "react";

export type MemView = "map" | "table";
const KEY = "ptr-memview-v1";
const listeners = new Set<() => void>();

function read(): MemView {
  try {
    return localStorage.getItem(KEY) === "table" ? "table" : "map";
  } catch {
    return "map";
  }
}

let current: MemView | null = null;

export function setMemView(v: MemView) {
  current = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* yoksay */
  }
  listeners.forEach((l) => l());
}

export function useMemView(): MemView {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => (current ??= read()),
    () => "map" as MemView,
  );
}
