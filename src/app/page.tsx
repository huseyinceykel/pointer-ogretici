import { HomeClient } from "@/components/HomeClient";
import { SITE } from "@/lib/site";

export default function Home() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <section className="grid items-center gap-8 pt-2 md:grid-cols-[1.25fr_1fr]">
        <div className="grid gap-3">
          <span className="chip chip-accent w-fit">C / C++ · Kastamonu Üniversitesi</span>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            İşaretçileri <span className="grad-text">bellekte görerek</span> öğren
          </h1>
          <p className="max-w-xl text-lg text-muted">
            {SITE.name}, kodun satır satır çalışırken belleği nasıl değiştirdiğini gösterir. Her adımda önce tahmin edersin, sonra çalıştırıp karşılaştırırsın.
          </p>
        </div>
        <div className="hero-art hidden md:block" aria-hidden="true">
          <div className="ha-bar"><i /><i /><i /></div>
          <div className="ha-row"><span className="ha-addr">0x61fefc</span><span>int <b>x</b></span><span className="ha-val">10</span></div>
          <div className="ha-row"><span className="ha-addr">0x61fef0</span><span>int* <b>p</b></span><span className="ha-val ha-hot">&amp;x</span></div>
          <div className="ha-row"><span className="ha-addr">satır 6</span><span>*p = 10;</span><span className="text-muted">✓</span></div>
        </div>
      </section>

      <HomeClient />

      <section aria-labelledby="how" className="grid gap-3">
        <h2 id="how" className="text-lg font-semibold">
          Nasıl çalışır?
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["1", "Tahmin et", "Kodu oku, belleğin ne olacağını kafanda canlandır ve bir şık seç."],
            ["2", "Çalıştır", "Kodu satır satır ilerlet; değişkenler, adresler ve oklar canlı güncellenir."],
            ["3", "Karşılaştır", "Yanılgın varsa hangi kavram olduğunu açıklarız ve ilgili hücreyi vurgularız."],
          ].map(([n, t, d]) => (
            <li key={n} className="card p-4">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-lg bg-accent-soft font-mono text-sm font-bold text-accent">{n}</div>
              <div className="font-semibold">{t}</div>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
