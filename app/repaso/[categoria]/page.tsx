import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/repaso/CategoryView";
import { CATEGORIES, getCategory } from "@/lib/repaso";
import { buildQuestions } from "@/lib/repaso/quiz";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ categoria: category.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ categoria: string }> }): Promise<Metadata> {
  const { categoria } = await params;
  const category = getCategory(categoria);
  return { title: category ? `${category.name} | Repaso | Labdex` : "Repaso | Labdex" };
}

export default async function RepasoCategoryPage({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const category = getCategory(categoria);
  if (!category) notFound();
  return (
    <CategoryView
      category={{ id: category.id, name: category.name, description: category.description, icon: category.icon, note: category.note }}
      cards={category.cards.map(({ id, name, abbr, summary, visual }) => ({ id, name, abbr, summary, visual }))}
      questionIds={buildQuestions(category).map((q) => q.id)}
    />
  );
}
