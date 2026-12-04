import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/repaso/QuizRunner";
import { CATEGORIES, getCategory } from "@/lib/repaso";
import { buildQuestions } from "@/lib/repaso/quiz";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ categoria: category.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ categoria: string }> }): Promise<Metadata> {
  const { categoria } = await params;
  const category = getCategory(categoria);
  return { title: category ? `Quiz: ${category.name} | Repaso | Labdex` : "Repaso | Labdex" };
}

export default async function RepasoQuizPage({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  const category = getCategory(categoria);
  if (!category) notFound();
  return (
    <QuizRunner
      category={{ id: category.id, name: category.name, cards: category.cards.map((c) => ({ id: c.id })) }}
      questions={buildQuestions(category)}
      cardNames={Object.fromEntries(category.cards.map((c) => [c.id, c.abbr ?? c.name]))}
    />
  );
}
