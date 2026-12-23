import type { Metadata } from "next";
import { Playground } from "@/components/Playground";

export const metadata: Metadata = { title: "Atölye" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Atölye</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Kendi kodunu yaz, adım adım çalıştır ve bellekte ne olduğunu izle. Tahmin et, çalıştır, karşılaştır.
        </p>
      </header>
      <Playground />
    </div>
  );
}
