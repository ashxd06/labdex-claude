import type { RepasoCategoryId } from "./types";

/** Lo mínimo que se necesita de una categoría para calcular el progreso. */
export interface CategoryLike {
  id: RepasoCategoryId;
  cards: { id: string }[];
}

/**
 * Progreso de Repaso. Lógica pura (sin acceso al navegador) para poder probarla.
 * Solo guarda IDs de fichas/preguntas y fechas de estudio: nunca datos clínicos.
 */
export interface QuizBest {
  score: number;
  total: number;
  date: string;
}

export interface RepasoProgress {
  version: 1;
  /** `${categoriaId}/${fichaId}` de las fichas ya revisadas. */
  seen: string[];
  /** Mejor resultado por categoría. */
  best: Partial<Record<RepasoCategoryId, QuizBest>>;
  /** IDs de preguntas falladas pendientes de repasar. */
  missed: string[];
  /** Días (fecha local AAAA-MM-DD) con actividad. */
  days: string[];
  quizzesDone: number;
  /** Preguntas falladas que luego se respondieron bien. */
  recovered: number;
}

export const STORAGE_KEY = "labdex-repaso-v1";

export function emptyProgress(): RepasoProgress {
  return { version: 1, seen: [], best: {}, missed: [], days: [], quizzesDone: 0, recovered: 0 };
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string"))] : [];

const count = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);

/** Lee el JSON guardado y descarta cualquier dato inválido en lugar de fallar. */
export function parseProgress(raw: string | null): { progress: RepasoProgress; corrupted: boolean } {
  if (!raw) return { progress: emptyProgress(), corrupted: false };
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("formato");
    const best: RepasoProgress["best"] = {};
    const rawBest = data.best && typeof data.best === "object" ? (data.best as Record<string, unknown>) : {};
    for (const [key, value] of Object.entries(rawBest)) {
      const v = value as Partial<QuizBest> | null;
      if (v && typeof v.score === "number" && typeof v.total === "number" && v.total > 0 && v.score >= 0 && v.score <= v.total) {
        best[key as RepasoCategoryId] = { score: v.score, total: v.total, date: typeof v.date === "string" ? v.date : "" };
      }
    }
    return {
      progress: {
        version: 1,
        seen: stringList(data.seen),
        best,
        missed: stringList(data.missed),
        days: stringList(data.days).sort(),
        quizzesDone: count(data.quizzesDone),
        recovered: count(data.recovered),
      },
      corrupted: false,
    };
  } catch {
    return { progress: emptyProgress(), corrupted: true };
  }
}

const withDay = (days: string[], today: string) => (days.includes(today) ? days : [...days, today].sort());

export function markSeen(p: RepasoProgress, categoryId: RepasoCategoryId, cardId: string, today = localDateKey()): RepasoProgress {
  const key = `${categoryId}/${cardId}`;
  if (p.seen.includes(key) && p.days.includes(today)) return p;
  return { ...p, seen: p.seen.includes(key) ? p.seen : [...p.seen, key], days: withDay(p.days, today) };
}

export interface QuizAnswer {
  questionId: string;
  correct: boolean;
}

/**
 * Registra un quiz terminado. El mejor puntaje se compara por porcentaje y
 * solo cuenta para quizzes de la categoría (no para el repaso de falladas,
 * que se marca con `isReview` y no pisa el mejor resultado).
 */
export function recordQuiz(
  p: RepasoProgress,
  categoryId: RepasoCategoryId,
  answers: QuizAnswer[],
  options: { isReview?: boolean; today?: string } = {},
): RepasoProgress {
  const today = options.today ?? localDateKey();
  const score = answers.filter((a) => a.correct).length;
  const total = answers.length;
  const wasMissed = new Set(p.missed);
  const stillMissed = new Set(p.missed);
  let recovered = p.recovered;
  for (const a of answers) {
    if (a.correct) {
      if (wasMissed.has(a.questionId)) recovered++;
      stillMissed.delete(a.questionId);
    } else {
      stillMissed.add(a.questionId);
    }
  }
  const prev = p.best[categoryId];
  const better = !options.isReview && total > 0 && (!prev || score / total > prev.score / prev.total);
  return {
    ...p,
    missed: [...stillMissed],
    days: withDay(p.days, today),
    quizzesDone: p.quizzesDone + 1,
    recovered,
    best: better ? { ...p.best, [categoryId]: { score, total, date: today } } : p.best,
  };
}

/** Racha: días consecutivos con actividad hasta hoy (o hasta ayer, si hoy aún no hay). */
export function streak(days: string[], today = new Date()): number {
  const set = new Set(days);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (set.has(localDateKey(cursor))) {
    n++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export function categoryProgress(p: RepasoProgress, category: CategoryLike) {
  const seen = category.cards.filter((card) => p.seen.includes(`${category.id}/${card.id}`)).length;
  const best = p.best[category.id] ?? null;
  return {
    seen,
    total: category.cards.length,
    complete: seen === category.cards.length && category.cards.length > 0,
    best,
    bestPercent: best ? Math.round((best.score / best.total) * 100) : null,
  };
}

export interface Badge {
  id: string;
  label: string;
  description: string;
  earned: boolean;
}

export function computeBadges(p: RepasoProgress, categories: CategoryLike[], today = new Date()): Badge[] {
  const bests = Object.values(p.best).filter((b): b is QuizBest => Boolean(b));
  return [
    { id: "primer-paso", label: "Primer paso", description: "Revisa tu primera ficha.", earned: p.seen.length >= 1 },
    {
      id: "explorador",
      label: "Explorador",
      description: "Revisa todas las fichas de una categoría.",
      earned: categories.some((c) => categoryProgress(p, c).complete),
    },
    { id: "primer-quiz", label: "Primer quiz", description: "Termina un quiz.", earned: p.quizzesDone >= 1 },
    { id: "buena-punteria", label: "Buena puntería", description: "Consigue 80 % o más en un quiz.", earned: bests.some((b) => b.score / b.total >= 0.8) },
    { id: "pleno", label: "Pleno", description: "Responde bien todas las preguntas de un quiz.", earned: bests.some((b) => b.score === b.total) },
    { id: "repasador", label: "Repasador", description: "Acierta una pregunta que antes habías fallado.", earned: p.recovered >= 1 },
    { id: "racha-3", label: "Racha de 3 días", description: "Estudia 3 días seguidos.", earned: streak(p.days, today) >= 3 },
  ];
}
