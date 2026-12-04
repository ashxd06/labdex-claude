import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardView } from "@/components/repaso/CardView";
import { CATEGORIES, getCategory, getNeighbors } from "@/lib/repaso";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.flatMap((category) => category.cards.map((card) => ({ categoria: category.id, ficha: card.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ categoria: string; ficha: string }> }): Promise<Metadata> {
  const { categoria, ficha } = await params;
  const card = getCategory(categoria)?.cards.find((c) => c.id === ficha);
  return { title: card ? `${card.abbr ?? card.name} | Repaso | Labdex` : "Repaso | Labdex" };
}

export default async function RepasoCardPage({ params }: { params: Promise<{ categoria: string; ficha: string }> }) {
  const { categoria, ficha } = await params;
  const category = getCategory(categoria);
  const card = category?.cards.find((c) => c.id === ficha);
  if (!category || !card) notFound();
  const { index, prev, next } = getNeighbors(category, card.id);
  return (
    <CardView
      categoryId={category.id}
      categoryName={category.name}
      card={card}
      position={index + 1}
      total={category.cards.length}
      prev={prev && { id: prev.id, name: prev.abbr ?? prev.name }}
      next={next && { id: next.id, name: next.abbr ?? next.name }}
    />
  );
}
