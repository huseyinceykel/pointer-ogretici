import type { Metadata } from "next";
import { ReviewClient } from "@/components/ReviewClient";

export const metadata: Metadata = { title: "Tekrar" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Tekrar</h1>
        <p className="mt-1 max-w-2xl text-muted">Sınav öncesi ya da ders dışında hızlı tekrar: sistem yanlış yaptığın konulardan soru seçer. Kendi hızında, istediğin kadar.</p>
      </header>
      <ReviewClient />
    </div>
  );
}
