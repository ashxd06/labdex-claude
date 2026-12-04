import type { RepasoCard, RepasoCategory, RepasoCategoryId } from "./types";
import { pruebas } from "./content/pruebas";
import { bacterias } from "./content/bacterias";
import { virus } from "./content/virus";
import { parasitos } from "./content/parasitos";
import { hongos } from "./content/hongos";
import { otros } from "./content/otros";

export * from "./types";

export const CATEGORIES: RepasoCategory[] = [pruebas, bacterias, virus, parasitos, hongos, otros];

export function isCategoryId(value: string): value is RepasoCategoryId {
  return CATEGORIES.some((category) => category.id === value);
}

export function getCategory(id: string): RepasoCategory | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function getCard(categoryId: string, cardId: string): RepasoCard | undefined {
  return getCategory(categoryId)?.cards.find((card) => card.id === cardId);
}

/** Ficha anterior y siguiente dentro de la misma categoría. */
export function getNeighbors(category: RepasoCategory, cardId: string) {
  const index = category.cards.findIndex((card) => card.id === cardId);
  return {
    index,
    prev: index > 0 ? category.cards[index - 1] : null,
    next: index >= 0 && index < category.cards.length - 1 ? category.cards[index + 1] : null,
  };
}
