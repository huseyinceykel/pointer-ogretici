"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

function trError(e: { message?: string; code?: string; status?: number } | null | undefined): string {
  const code = e?.code ?? "";
  const msg = (e?.message ?? "").toLowerCase();
  if (e?.status === 503) return "Giriş sistemi şu an hazır değil. Biraz sonra tekrar dene; öğrenmeye giriş yapmadan devam edebilirsin.";
  if (e?.status === 429) return "Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar dene.";
  if (code === "INVALID_EMAIL_OR_PASSWORD" || msg.includes("invalid email or password")) return "E-posta veya şifre hatalı.";
  if (code === "USER_ALREADY_EXISTS" || msg.includes("already exists")) return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.";
  if (code === "PASSWORD_TOO_SHORT" || msg.includes("too short")) return "Şifre en az 8 karakter olmalı.";
  if (code === "INVALID_EMAIL" || msg.includes("invalid email")) return "Geçerli bir e-posta adresi gir.";
  return "Bir sorun oluştu. Bağlantını kontrol edip tekrar dene.";
}

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "up" && password.length < 8) {
      setError("Şifre en az 8 karakter olmalı.");
      return;
    }
    setBusy(true);
    try {
      const res =
        mode === "in"
          ? await authClient.signIn.email({ email: email.trim(), password })
          : await authClient.signUp.email({ email: email.trim(), password, name: name.trim() || email.split("@")[0] });
      if (res.error) {
        setError(trError(res.error));
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError(trError(null));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1" role="tablist">
        {(["in", "up"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`min-h-10 rounded-lg text-sm font-semibold transition-colors ${mode === m ? "bg-surface shadow-sm" : "text-muted"}`}
          >
            {m === "in" ? "Giriş yap" : "Kayıt ol"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="grid gap-3" noValidate>
        {mode === "up" && (
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium">
              Adın
            </label>
            <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nasıl hitap edelim?" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            E-posta
          </label>
          <input id="email" className="input" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="pw" className="mb-1 block text-sm font-medium">
            Şifre
          </label>
          <input
            id="pw"
            className="input"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
            minLength={mode === "up" ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "up" && <p className="mt-1 text-xs text-muted">En az 8 karakter. Şifreni unutursan sıfırlama yok; güvenli bir yere not al.</p>}
        </div>
        {error && (
          <p className="rounded-lg bg-err-soft px-3 py-2 text-sm text-err" role="alert">
            {error}
          </p>
        )}
        {mode === "up" && (
          <p className="text-xs text-muted">
            Hesap açarak e-posta adresinin ve ilerleme verinin saklanmasını kabul etmiş olursun.
          </p>
        )}
        <button className="btn btn-primary mt-1" type="submit" disabled={busy || !email || !password}>
          {busy ? "Bekle…" : mode === "in" ? "Giriş yap" : "Hesap oluştur"}
        </button>
      </form>
    </div>
  );
}
