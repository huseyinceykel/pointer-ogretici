"use client";

import { useEffect, useRef, useState } from "react";

const PREFIX = "ptr-draft-v1:";

function read(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

/**
 * Yazılan kodu tarayıcıda saklar (sayfa yenilense, adım değişse de kaybolmaz).
 * Sunucu render'ında başlangıç metni kullanılır, tarayıcıda ilk fırsatta kayıtlı taslak yüklenir.
 */
export function useDraft(key: string, initial: string): [string, (v: string) => void, () => void] {
  const [value, setValue] = useState(initial);
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    const saved = read(key);
    // başlangıç iskeletinden farklı ve boş olmayan bir taslak varsa yükle
    if (saved !== null && saved.trim() !== "" && saved !== initial) {
      queueMicrotask(() => setValue(saved));
    }
  }, [key, initial]);

  const set = (v: string) => {
    setValue(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        if (v === initial) localStorage.removeItem(PREFIX + key);
        else localStorage.setItem(PREFIX + key, v);
      } catch {
        /* depolama kapalı olabilir */
      }
    }, 400);
  };

  const reset = () => {
    setValue(initial);
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* yoksay */
    }
  };

  return [value, set, reset];
}
