import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { authEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Giriş" };

export default function Page() {
  if (!authEnabled()) {
    return (
      <div className="mx-auto grid max-w-md gap-4 pt-4">
        <h1 className="text-2xl font-semibold tracking-tight">Hesap girişi yakında</h1>
        <p className="text-muted">
          Hesapla giriş henüz açık değil. Şimdilik her şey giriş yapmadan çalışıyor: ilerlemen bu cihazda saklanır ve tarayıcı verilerini silmediğin sürece kaybolmaz.
        </p>
        <Link href="/" className="btn btn-primary w-fit">
          Modüllere dön
        </Link>
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-md gap-5 pt-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Hesabına gir</h1>
        <p className="mt-1 text-muted">
          Giriş yaparsan ilerlemen hesabına kaydedilir: telefondan bıraktığın yerden bilgisayarda devam edebilirsin. Giriş yapmadan da öğrenebilirsin; ilerleme o cihazda saklanır.
        </p>
      </header>
      <AuthForm />
    </div>
  );
}
