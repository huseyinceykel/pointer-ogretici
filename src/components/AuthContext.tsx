"use client";

import { createContext, useContext } from "react";
import { authClient } from "@/lib/auth-client";

export interface AuthState {
  /** sunucuda veritabanı tanımlı mı (giriş sistemi açık mı) */
  enabled: boolean;
  user: { id: string; name: string; email: string } | null;
  isPending: boolean;
}

const Ctx = createContext<AuthState>({ enabled: false, user: null, isPending: false });

function Live({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  const user = data?.user ? { id: data.user.id, name: data.user.name ?? "", email: data.user.email } : null;
  return <Ctx.Provider value={{ enabled: true, user, isPending }}>{children}</Ctx.Provider>;
}

/** Giriş sistemi kapalıyken (veritabanı yok) hiç ağ isteği atılmaz; arayüz misafir modunda çalışır. */
export function AuthProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  if (!enabled) return <Ctx.Provider value={{ enabled: false, user: null, isPending: false }}>{children}</Ctx.Provider>;
  return <Live>{children}</Live>;
}

export function useAuth() {
  return useContext(Ctx);
}
