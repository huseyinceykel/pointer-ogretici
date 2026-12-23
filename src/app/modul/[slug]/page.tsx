import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MODULES, moduleBySlug } from "@/content";
import { ModuleRunner } from "@/components/ModuleRunner";

export function generateStaticParams() {
  return MODULES.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/modul/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const m = moduleBySlug(slug);
  return { title: m ? `Modül ${m.n}: ${m.title}` : "Modül" };
}

export default async function Page({ params }: PageProps<"/modul/[slug]">) {
  const { slug } = await params;
  if (!moduleBySlug(slug)) notFound();
  return <ModuleRunner slug={slug} />;
}
