import type { Metadata } from "next";
import { MisconceptionList } from "@/components/MisconceptionList";

export const metadata: Metadata = { title: "Kavram yanılgıları" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Sık yapılan kavram yanılgıları</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Literatürde ve derslerde pointer öğrenirken en sık rastlanan yedi yanılgı. Her birinin doğrusunu ve bir karşı örneği, kodu adım adım çalıştırarak görebilirsin.
        </p>
      </header>
      <MisconceptionList />
    </div>
  );
}
