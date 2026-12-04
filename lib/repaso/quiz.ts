import { CATEGORIES } from "./index";
import { VISUALS } from "./visuals";
import type { QuizQuestion, RepasoCategory } from "./types";

export type Rand = () => number;

export function shuffle<T>(items: readonly T[], rand: Rand = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Toma `n` distractores distintos de la respuesta, priorizando `primary`. */
function distractors(answer: string, primary: string[], fallback: string[], n: number, rand: Rand): string[] {
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  for (const pool of [shuffle(primary, rand), shuffle(fallback, rand)]) {
    for (const option of pool) {
      if (out.length >= n) break;
      if (seen.has(option)) continue;
      seen.add(option);
      out.push(option);
    }
  }
  return out;
}

const norm = (value: string) => value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Genera todas las preguntas posibles de una categoría a partir de sus fichas:
 * una de opción múltiple por ficha (redactada a mano), una de abreviatura
 * cuando la abreviatura aporta algo distinto al nombre, y una de
 * reconocimiento visual cuando la ilustración es única en la categoría.
 * Los IDs son estables (`fichaId:tipo`) para poder repasar las falladas.
 */
export function buildQuestions(category: RepasoCategory, rand: Rand = Math.random): QuizQuestion[] {
  const others = CATEGORIES.filter((c) => c.id !== category.id).flatMap((c) => c.cards);
  const questions: QuizQuestion[] = [];

  category.cards.forEach((card, index) => {
    const peers = category.cards.filter((c) => c.id !== card.id);

    questions.push({
      id: `${card.id}:multiple`,
      categoryId: category.id,
      cardId: card.id,
      type: "multiple",
      prompt: card.question.prompt,
      options: [card.question.answer, ...card.question.wrong],
      answer: card.question.answer,
      explanation: card.question.explanation,
    });

    if (card.abbr && !norm(card.name).includes(norm(card.abbr))) {
      const nameToAbbr = index % 2 === 0;
      const answer = nameToAbbr ? card.abbr : card.name;
      const primary = peers.filter((c) => c.abbr).map((c) => (nameToAbbr ? (c.abbr as string) : c.name));
      const fallback = others.filter((c) => c.abbr).map((c) => (nameToAbbr ? (c.abbr as string) : c.name));
      questions.push({
        id: `${card.id}:abbr`,
        categoryId: category.id,
        cardId: card.id,
        type: "abbr",
        prompt: nameToAbbr ? `¿Qué abreviatura corresponde a «${card.name}»?` : `¿A qué corresponde la abreviatura «${card.abbr}»?`,
        options: [answer, ...distractors(answer, primary, fallback, 3, rand)],
        answer,
        explanation: `${card.name} se abrevia ${card.abbr}. ${card.keyIdea}`,
      });
    }

    const visual = VISUALS[card.visual];
    const shared = peers.some((c) => c.visual === card.visual);
    if (visual && !shared) {
      const primary = peers.map((c) => VISUALS[c.visual]?.label).filter((l): l is string => Boolean(l));
      const fallback = others.map((c) => VISUALS[c.visual]?.label).filter((l): l is string => Boolean(l));
      questions.push({
        id: `${card.id}:image`,
        categoryId: category.id,
        cardId: card.id,
        type: "image",
        prompt: "Observa la ilustración esquemática. ¿Qué característica o escena representa?",
        visual: card.visual,
        options: [visual.label, ...distractors(visual.label, primary, fallback, 3, rand)],
        answer: visual.label,
        explanation: `La ilustración corresponde a ${card.name}: ${visual.label.charAt(0).toLowerCase()}${visual.label.slice(1)}. ${card.keyIdea}`,
      });
    }
  });

  return questions;
}

export type QuizSize = 5 | 10 | "all";

/**
 * Elige preguntas repartidas entre todas las fichas (una por ficha en cada
 * vuelta) para que el quiz mezcle los contenidos de la categoría, y
 * mezcla el orden de las opciones.
 */
export function pickQuestions(all: QuizQuestion[], size: QuizSize, rand: Rand = Math.random): QuizQuestion[] {
  const limit = size === "all" ? all.length : Math.min(size, all.length);
  const byCard = new Map<string, QuizQuestion[]>();
  for (const q of shuffle(all, rand)) {
    byCard.set(q.cardId, [...(byCard.get(q.cardId) ?? []), q]);
  }
  const groups = shuffle([...byCard.values()], rand);
  const picked: QuizQuestion[] = [];
  while (picked.length < limit) {
    let added = false;
    for (const group of groups) {
      const next = group.shift();
      if (next) {
        picked.push(next);
        added = true;
        if (picked.length >= limit) break;
      }
    }
    if (!added) break;
  }
  return shuffle(picked, rand).map((q) => ({ ...q, options: shuffle(q.options, rand) }));
}

/** Preguntas falladas anteriormente que siguen existiendo en la categoría. */
export function missedQuestions(all: QuizQuestion[], missedIds: readonly string[]): QuizQuestion[] {
  const set = new Set(missedIds);
  return all.filter((q) => set.has(q.id));
}
