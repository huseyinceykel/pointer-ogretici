"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-4 pt-16 text-center" role="alert">
      <div className="font-mono text-4xl font-bold text-err">!</div>
      <h1 className="text-2xl font-semibold tracking-tight">Bir şeyler ters gitti</h1>
      <p className="text-muted">Beklenmeyen bir hata oluştu. İlerlemen cihazında güvende; sayfayı yeniden denemen yeterli olabilir.</p>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={reset}>
          Yeniden dene
        </button>
        <Link href="/" className="btn">
          Ana sayfa
        </Link>
      </div>
    </div>
  );
}
