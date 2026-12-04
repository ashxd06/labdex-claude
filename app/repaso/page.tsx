import type { Metadata } from "next";
import { RepasoHub, type CategorySummary } from "@/components/repaso/RepasoHub";
import { CATEGORIES } from "@/lib/repaso";
import { buildQuestions } from "@/lib/repaso/quiz";

export const metadata: Metadata = {
  title: "Repaso | Labdex",
  description: "Fichas breves, ilustraciones y quizzes para repasar pruebas de laboratorio y microorganismos.",
};

export default function RepasoPage() {
  const categories: CategorySummary[] = CATEGORIES.map((category) => ({
    id: category.id,
    name: category.name,
    description: category.description,
    icon: category.icon,
    cardIds: category.cards.map((card) => card.id),
    questionIds: buildQuestions(category).map((q) => q.id),
  }));
  return <RepasoHub categories={categories} />;
}
