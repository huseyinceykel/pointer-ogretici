"use client";

import { useSyncExternalStore } from "react";
import { KEY_RE, mergeItem, mergeMaps, type ProgressItem, type ProgressMap } from "./progress-types";

const LS_KEY = "ptr-progress-v1";
const LS_PENDING = "ptr-progress-pending-v1";
const LS_OWNER = "ptr-progress-owner-v1";

type Status = "local" | "saving" | "saved" | "error";

let state: ProgressMap = {};
let pending: Set<string> = new Set();
let loaded = false;
let signedIn = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let syncStatus: Status = "local";
const listeners = new Set<() => void>();
const EMPTY: ProgressMap = {};

function safeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* depolama kapalı olabilir; uygulama yine çalışır */
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  // iki değer ayrı ayrı okunur: biri bozuksa diğeri (asıl ilerleme) silinmesin
  try {
    const parsed = JSON.parse(safeGet(LS_KEY) ?? "{}");
    state = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as ProgressMap) : {};
  } catch {
    state = {};
  }
  try {
    const p = JSON.parse(safeGet(LS_PENDING) ?? "[]");
    pending = new Set(Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : []);
  } catch {
    pending = new Set();
  }
  for (const k of Object.keys(state)) if (!KEY_RE.test(k) || typeof state[k]?.at !== "number") delete state[k];
}

function persist() {
  safeSet(LS_KEY, JSON.stringify(state));
  safeSet(LS_PENDING, JSON.stringify([...pending]));
}

function emit() {
  state = { ...state }; // yeni referans: useSyncExternalStore değişimi görsün
  listeners.forEach((l) => l());
}

function setStatus(s: Status) {
  syncStatus = s;
  listeners.forEach((l) => l());
}

async function flush() {
  if (!signedIn || pending.size === 0) return;
  const items: ProgressMap = {};
  for (const k of pending) if (state[k]) items[k] = state[k];
  const keys = Object.keys(items);
  if (keys.length === 0) {
    pending.clear();
    persist();
    return;
  }
  setStatus("saving");
  try {
    for (let i = 0; i < keys.length; i += 200) {
      const chunk: ProgressMap = {};
      keys.slice(i, i + 200).forEach((k) => (chunk[k] = items[k]));
      const res = await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: chunk }),
      });
      if (!res.ok) throw new Error(String(res.status));
    }
    keys.forEach((k) => pending.delete(k));
    persist();
    setStatus("saved");
  } catch {
    setStatus("error"); // yerel kuyrukta kalır; sonraki fırsatta yeniden denenir
  }
}

function scheduleFlush(delay = 800) {
  if (!signedIn) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

/** Oturum açılınca: sunucudaki ilerlemeyi yerelle birleştirir, eksikleri sunucuya gönderir. */
export async function attachSession(userId: string | null) {
  load();
  signedIn = !!userId;
  if (!userId) {
    setStatus("local");
    return;
  }
  // Bu cihazdaki yerel ilerleme başka bir hesaba aitse (paylaşılan bilgisayar) onu yeni hesaba karıştırma
  const owner = safeGet(LS_OWNER);
  if (owner && owner !== userId) {
    state = {};
    pending.clear();
  }
  safeSet(LS_OWNER, userId);
  try {
    const res = await fetch("/api/progress", { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const { items } = (await res.json()) as { items: ProgressMap };
    const merged = mergeMaps(state, items);
    for (const [k, v] of Object.entries(merged)) {
      const s = items[k];
      if (!s || JSON.stringify(mergeItem(s, v)) !== JSON.stringify(s)) pending.add(k);
    }
    state = merged;
    persist();
    emit();
    await flush();
  } catch {
    setStatus("error");
  }
}

export function detachSession() {
  signedIn = false;
  setStatus("local");
}

export function updateItem(key: string, fn: (old: ProgressItem | undefined) => Partial<ProgressItem>) {
  load();
  if (!KEY_RE.test(key)) return;
  const old = state[key];
  state[key] = { ...old, ...fn(old), at: Date.now() };
  pending.add(key);
  persist();
  emit();
  scheduleFlush();
}

export function markStep(moduleSlug: string, stepId: string) {
  updateItem(`s:${moduleSlug}:${stepId}`, () => ({ done: true }));
}

export function recordAttempt(exId: string, correct: boolean, mis?: string) {
  updateItem(`e:${exId}`, (old) => {
    const attempts = (old?.attempts ?? 0) + 1;
    const m = { ...(old?.mis ?? {}) };
    if (mis) m[mis] = (m[mis] ?? 0) + 1;
    return {
      attempts,
      done: old?.done || correct || undefined,
      firstTry: old?.firstTry ?? (correct && attempts === 1),
      mis: Object.keys(m).length ? m : undefined,
    };
  });
}

/** Tekrar modunda doğru çözüldü: ustalık sayacını artır. */
export function recordReview(exId: string) {
  updateItem(`e:${exId}`, (old) => ({ rv: (old?.rv ?? 0) + 1, done: true }));
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => scheduleFlush(200));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useProgress(): ProgressMap {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
}

export function useSyncStatus(): Status {
  return useSyncExternalStore(
    subscribe,
    () => syncStatus,
    () => "local" as Status,
  );
}

export function resetLocalProgress() {
  state = {};
  pending.clear();
  persist();
  emit();
}
