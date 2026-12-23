import type { Metadata } from "next";
import { ScaleClient } from "@/components/ScaleClient";

export const metadata: Metadata = { title: "Ön / son test" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Ön / son test</h1>
        <p className="mt-1 max-w-2xl text-muted">Öğrenmenin ne kadar işe yaradığını görmek için kısa bir değerlendirme: bilgi soruları ve tutum/öz yeterlik ifadeleri.</p>
      </header>
      <ScaleClient />
    </div>
  );
}
