import { describe, expect, it } from "vitest";
import { CATEGORIES, getNeighbors } from "./index";
import { VISUALS } from "./visuals";
import { buildQuestions, missedQuestions, pickQuestions, shuffle } from "./quiz";
import {
  categoryProgress,
  computeBadges,
  emptyProgress,
  markSeen,
  parseProgress,
  recordQuiz,
  streak,
} from "./progress";

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

describe("contenido de Repaso", () => {
  it("cada ficha tiene todos los campos y una ilustración existente", () => {
    for (const category of CATEGORIES) {
      expect(category.cards.length).toBeGreaterThanOrEqual(3);
      for (const card of category.cards) {
        for (const field of [card.name, card.summary, card.usefulness, card.keyIdea, card.visualRef]) {
          expect(field.trim().length).toBeGreaterThan(5);
        }
        expect(VISUALS[card.visual], `${category.id}/${card.id}`).toBeDefined();
        expect(card.question.wrong).toHaveLength(3);
        expect(new Set([card.question.answer, ...card.question.wrong]).size).toBe(4);
      }
    }
  });

  it("los IDs de ficha son únicos por categoría y las ilustraciones no se repiten", () => {
    const visuals = CATEGORIES.flatMap((c) => c.cards.map((card) => card.visual));
    expect(new Set(visuals).size).toBe(visuals.length);
    for (const category of CATEGORIES) {
      const ids = category.cards.map((card) => card.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("no incluye rangos numéricos de referencia en pruebas", () => {
    const pruebas = CATEGORIES.find((c) => c.id === "pruebas")!;
    expect(pruebas.note).toMatch(/var[ií]an/i);
    for (const card of pruebas.cards) {
      expect(`${card.summary} ${card.usefulness}`).not.toMatch(/\d+\s?(–|-|a)\s?\d+\s?(mg|g\/dl|u\/l|%)/i);
    }
  });

  it("calcula la ficha anterior y siguiente", () => {
    const category = CATEGORIES[0];
    const first = getNeighbors(category, category.cards[0].id);
    expect(first.prev).toBeNull();
    expect(first.next?.id).toBe(category.cards[1].id);
    const last = getNeighbors(category, category.cards[category.cards.length - 1].id);
    expect(last.next).toBeNull();
  });
});

describe("generación de quizzes", () => {
  it("cada pregunta tiene opciones únicas que incluyen la respuesta", () => {
    for (const category of CATEGORIES) {
      for (const q of buildQuestions(category, seeded(3))) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.answer);
      }
    }
  });

  it("incluye los tres formatos en las categorías de microorganismos", () => {
    const types = new Set(buildQuestions(CATEGORIES.find((c) => c.id === "bacterias")!).map((q) => q.type));
    expect(types).toEqual(new Set(["multiple", "abbr", "image"]));
  });

  it("los IDs de pregunta son estables y únicos", () => {
    for (const category of CATEGORIES) {
      const a = buildQuestions(category, seeded(1)).map((q) => q.id);
      const b = buildQuestions(category, seeded(99)).map((q) => q.id);
      expect(a).toEqual(b);
      expect(new Set(a).size).toBe(a.length);
    }
  });

  it("mezcla las fichas: un quiz corto cubre fichas distintas", () => {
    const category = CATEGORIES.find((c) => c.id === "bacterias")!;
    const picked = pickQuestions(buildQuestions(category), 5, seeded(5));
    expect(picked).toHaveLength(5);
    expect(new Set(picked.map((q) => q.cardId)).size).toBe(5);
  });

  it("el quiz completo incluye todas las preguntas y respeta el tope", () => {
    const category = CATEGORIES.find((c) => c.id === "otros")!;
    const all = buildQuestions(category);
    expect(pickQuestions(all, "all")).toHaveLength(all.length);
    expect(pickQuestions(all, 10).length).toBe(Math.min(10, all.length));
  });

  it("filtra las preguntas falladas que existen", () => {
    const all = buildQuestions(CATEGORIES[0]);
    expect(missedQuestions(all, [all[0].id, "no-existe"]).map((q) => q.id)).toEqual([all[0].id]);
  });

  it("shuffle conserva los elementos", () => {
    expect([...shuffle([1, 2, 3, 4], seeded(2))].sort()).toEqual([1, 2, 3, 4]);
  });
});

describe("progreso", () => {
  it("parseProgress tolera datos vacíos, inválidos y parciales", () => {
    expect(parseProgress(null).corrupted).toBe(false);
    expect(parseProgress("{no json").corrupted).toBe(true);
    expect(parseProgress("[1,2]").corrupted).toBe(true);
    const { progress } = parseProgress(JSON.stringify({ seen: ["a/b", 3], best: { pruebas: { score: 9, total: 3 } }, quizzesDone: -4 }));
    expect(progress.seen).toEqual(["a/b"]);
    expect(progress.best).toEqual({});
    expect(progress.quizzesDone).toBe(0);
  });

  it("marca fichas vistas sin duplicar y registra el día", () => {
    let p = markSeen(emptyProgress(), "pruebas", "alt", "2026-12-01");
    p = markSeen(p, "pruebas", "alt", "2026-12-01");
    expect(p.seen).toEqual(["pruebas/alt"]);
    expect(p.days).toEqual(["2026-12-01"]);
  });

  it("guarda el mejor puntaje, agrega falladas y las quita al acertar", () => {
    let p = recordQuiz(emptyProgress(), "virus", [
      { questionId: "a:multiple", correct: true },
      { questionId: "b:multiple", correct: false },
    ], { today: "2026-12-01" });
    expect(p.best.virus).toEqual({ score: 1, total: 2, date: "2026-12-01" });
    expect(p.missed).toEqual(["b:multiple"]);

    p = recordQuiz(p, "virus", [{ questionId: "b:multiple", correct: true }], { isReview: true, today: "2026-12-02" });
    expect(p.missed).toEqual([]);
    expect(p.recovered).toBe(1);
    expect(p.best.virus?.score).toBe(1); // el repaso no pisa el mejor resultado

    p = recordQuiz(p, "virus", [{ questionId: "a:multiple", correct: false }, { questionId: "b:multiple", correct: false }], { today: "2026-12-02" });
    expect(p.best.virus?.score).toBe(1); // peor resultado no reemplaza
  });

  it("calcula la racha por días locales consecutivos", () => {
    const today = new Date(2026, 11, 3);
    expect(streak([], today)).toBe(0);
    expect(streak(["2026-12-03", "2026-12-02", "2026-12-01"], today)).toBe(3);
    expect(streak(["2026-12-02", "2026-12-01"], today)).toBe(2); // aún sin actividad hoy
    expect(streak(["2026-11-28"], today)).toBe(0);
    expect(streak(["2026-12-03", "2026-12-01"], today)).toBe(1);
  });

  it("calcula progreso por categoría e insignias", () => {
    const category = CATEGORIES.find((c) => c.id === "otros")!;
    let p = emptyProgress();
    for (const card of category.cards) p = markSeen(p, category.id, card.id, "2026-12-03");
    expect(categoryProgress(p, category)).toMatchObject({ seen: category.cards.length, complete: true, best: null });
    p = recordQuiz(p, category.id, [{ questionId: "x", correct: true }], { today: "2026-12-03" });
    expect(categoryProgress(p, category).bestPercent).toBe(100);
    const earned = computeBadges(p, CATEGORIES, new Date(2026, 11, 3)).filter((b) => b.earned).map((b) => b.id);
    expect(earned).toEqual(expect.arrayContaining(["primer-paso", "explorador", "primer-quiz", "buena-punteria", "pleno"]));
    expect(earned).not.toContain("racha-3");
  });
});
