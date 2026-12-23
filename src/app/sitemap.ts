import type { MetadataRoute } from "next";
import { MODULES } from "@/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/atolye", "/tekrar", "/yanilgilar", "/olcek"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.6 }));
  const mods = MODULES.map((m) => ({ url: `${SITE_URL}/modul/${m.slug}`, changeFrequency: "monthly" as const, priority: 0.8 }));
  return [...pages, ...mods];
}
