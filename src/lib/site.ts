export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pointer-ogretici.vercel.app";

export const SITE = {
  name: "İşaretçi Atölyesi",
  short: "Pointer",
  tagline: "C/C++ işaretçilerini bellekte görerek öğren",
  description:
    "Kastamonu Üniversitesi Bilgisayar Mühendisliği öğrencileri için, C/C++ işaretçilerini (pointer) bellek modeli üzerinden adım adım görselleştiren etkileşimli Türkçe öğretim materyali.",
  authors: ["Hüseyin Eren ÇEYKEL", "Yunus DELİBAŞ"],
  advisor: "Doç. Dr. Ekmel ÇETİN",
  org: "Kastamonu Üniversitesi, Mühendislik ve Mimarlık Fakültesi, Bilgisayar Mühendisliği",
} as const;
