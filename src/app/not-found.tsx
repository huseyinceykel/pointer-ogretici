import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-4 pt-16 text-center">
      <div className="font-mono text-5xl font-bold text-accent">NULL</div>
      <h1 className="text-2xl font-semibold tracking-tight">Bu adres boş çıktı</h1>
      <p className="text-muted">Aradığın sayfa yok ya da taşınmış. İşaretçiler gibi: gösterdiği yerde bir şey bulunmayabilir.</p>
      <div className="flex gap-2">
        <Link href="/" className="btn btn-primary">
          Modüllere dön
        </Link>
        <Link href="/atolye" className="btn">
          Atölye
        </Link>
      </div>
    </div>
  );
}
