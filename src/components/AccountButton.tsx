"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { attachSession, detachSession, resetLocalProgress, useSyncStatus } from "@/lib/progress";
import { useAuth } from "./AuthContext";

/** Oturum değişince ilerlemeyi sunucuyla eşitler. */
export function ProgressSync() {
  const { user, enabled, isPending } = useAuth();
  const id = user?.id ?? null;
  useEffect(() => {
    if (!enabled || isPending) return;
    if (id) void attachSession(id);
    else detachSession();
  }, [id, enabled, isPending]);
  return null;
}

const STATUS: Record<string, string> = {
  local: "Bu cihazda saklanıyor",
  saving: "Kaydediliyor…",
  saved: "Hesabına kaydedildi",
  error: "Bağlantı yok: sonra tekrar denenecek",
};

export function AccountButton() {
  const { user, enabled, isPending } = useAuth();
  const status = useSyncStatus();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // giriş sistemi kapalıyken (veritabanı yok) hiçbir giriş arayüzü gösterme
  if (!enabled) return null;
  if (isPending) return <div className="h-10 w-10" aria-hidden="true" />;

  if (!user) {
    return (
      <Link href="/giris" className="btn btn-primary !min-h-10 !px-3.5 text-sm">
        Giriş
      </Link>
    );
  }

  const name = user.name || user.email;
  return (
    <div ref={box} className="relative">
      <button
        className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft font-semibold text-accent"
        onClick={() => setOpen((o) => !o)}
        aria-label="Hesap menüsü"
        aria-expanded={open}
      >
        {name.slice(0, 1).toLocaleUpperCase("tr")}
      </button>
      {open && (
        <div className="card absolute right-0 top-12 z-40 w-64 p-3 shadow-lg" role="menu">
          <div className="truncate font-medium">{user.name}</div>
          <div className="truncate text-xs text-muted">{user.email}</div>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted">
            <span className={`h-2 w-2 rounded-full ${status === "error" ? "bg-err" : status === "saving" ? "bg-warn" : "bg-ok"}`} />
            {STATUS[status]}
          </div>
          <button
            className="btn mt-3 w-full"
            onClick={async () => {
              await authClient.signOut();
              resetLocalProgress(); // paylaşılan cihazda bir sonraki kişi eski ilerlemeyi görmesin
              setOpen(false);
            }}
          >
            Çıkış yap
          </button>
        </div>
      )}
    </div>
  );
}
