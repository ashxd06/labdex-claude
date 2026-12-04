"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Info, ListChecks, RotateCcw, Trophy, X } from "lucide-react";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { OptionList } from "@/components/repaso/OptionList";
import { RepasoVisual } from "@/components/repaso/RepasoVisual";
import { useRepasoProgress } from "@/components/repaso/useRepasoProgress";
import { missedQuestions, pickQuestions, shuffle, type QuizSize } from "@/lib/repaso/quiz";
import { computeBadges, recordQuiz, type QuizAnswer } from "@/lib/repaso/progress";
import type { QuizQuestion, RepasoCategoryId } from "@/lib/repaso/types";

type Mode = QuizSize | "falladas" | "custom";
type Phase = "setup" | "run" | "done";

interface Result extends QuizAnswer {
  question: QuizQuestion;
  chosen: string;
}

const TYPE_LABEL: Record<QuizQuestion["type"], string> = {
  multiple: "Opción múltiple",
  abbr: "Abreviatura",
  image: "Reconocer en la ilustración",
};

export function QuizRunner({
  category,
  questions,
  cardNames,
}: {
  category: { id: RepasoCategoryId; name: string; cards: { id: string }[] };
  questions: QuizQuestion[];
  cardNames: Record<string, string>;
}) {
  const { progress, ready, update } = useRepasoProgress();
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<Mode>(5);
  const [run, setRun] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [newBadges, setNewBadges] = useState<string[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  const promptId = useId();

  const pending = missedQuestions(questions, progress.missed);
  const total = questions.length;
  const sizes: QuizSize[] = [5, 10].filter((n) => n < total) as QuizSize[];
  sizes.push("all");

  useEffect(() => {
    if (selected !== null) nextRef.current?.focus();
  }, [selected]);

  function begin(list: QuizQuestion[], nextMode: Mode) {
    setMode(nextMode);
    setRun(list);
    setIndex(0);
    setSelected(null);
    setResults([]);
    setNewBadges([]);
    setPhase("run");
    window.scrollTo({ top: 0 });
  }

  function start(size: QuizSize) {
    begin(pickQuestions(questions, size), size);
  }

  function startReview(list: QuizQuestion[], nextMode: Mode) {
    begin(shuffle(list).map((q) => ({ ...q, options: shuffle(q.options) })), nextMode);
  }

  function choose(option: string) {
    if (selected !== null) return;
    const q = run[index];
    setSelected(option);
    setResults((r) => [...r, { questionId: q.id, correct: option === q.answer, question: q, chosen: option }]);
  }

  function next() {
    if (index + 1 < run.length) {
      setIndex(index + 1);
      setSelected(null);
      return;
    }
    const answers: QuizAnswer[] = results.map(({ questionId, correct }) => ({ questionId, correct }));
    const isReview = mode === "falladas" || mode === "custom";
    const before = computeBadges(progress, [category]).filter((b) => b.earned).map((b) => b.id);
    const after = computeBadges(recordQuiz(progress, category.id, answers, { isReview }), [category]);
    setNewBadges(after.filter((b) => b.earned && !before.includes(b.id)).map((b) => b.label));
    update((p) => recordQuiz(p, category.id, answers, { isReview }));
    setPhase("done");
    window.scrollTo({ top: 0 });
  }

  const crumbs = (
    <Breadcrumbs
      items={[
        { label: "Inicio", href: "/" },
        { label: "Repaso", href: "/repaso" },
        { label: category.name, href: `/repaso/${category.id}` },
        { label: "Quiz" },
      ]}
    />
  );
  const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover";
  const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border-strong bg-surface-2 px-5 py-2.5 text-sm font-semibold text-text transition-colors hover:border-accent hover:text-accent";

  if (total === 0) {
    return (
      <div className="space-y-6">
        {crumbs}
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-text-muted">Esta categoría aún no tiene preguntas.</p>
      </div>
    );
  }

  if (phase === "setup") {
    const seen = category.cards.filter((c) => progress.seen.includes(`${category.id}/${c.id}`)).length;
    return (
      <div className="space-y-6">
        {crumbs}
        <header>
          <h1 className="text-2xl font-semibold text-text sm:text-3xl">Quiz: {category.name}</h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted">
            Preguntas mezcladas de todas las fichas, con opción múltiple, abreviaturas y reconocimiento en ilustraciones. Verás si acertaste y una explicación breve.
          </p>
        </header>
        {ready && seen < category.cards.length && (
          <p className="flex gap-2 rounded-lg border border-border bg-surface-2/60 p-3 text-xs leading-5 text-text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            Has revisado {seen} de {category.cards.length} fichas. Puedes hacer el quiz ahora, o <Link href={`/repaso/${category.id}`} className="font-semibold text-accent hover:underline">repasar las fichas primero</Link>.
          </p>
        )}
        <section aria-labelledby="quiz-cantidad" className="rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)]">
          <h2 id="quiz-cantidad" className="text-base font-semibold text-text">¿Cuántas preguntas?</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {sizes.map((size) => (
              <button key={String(size)} type="button" onClick={() => start(size)} className="flex min-h-16 flex-col items-center justify-center rounded-lg border border-border bg-bg-raised/60 px-4 py-3 text-center transition-colors hover:border-accent hover:bg-surface-2">
                <span className="text-xl font-semibold text-text">{size === "all" ? total : size}</span>
                <span className="text-xs text-text-muted">{size === "all" ? "Quiz completo" : "Quiz corto"}</span>
              </button>
            ))}
          </div>
        </section>
        <section aria-labelledby="quiz-falladas" className="rounded-xl border border-border bg-surface p-5">
          <h2 id="quiz-falladas" className="flex items-center gap-2 text-base font-semibold text-text">
            <RotateCcw className="size-4 text-accent" aria-hidden="true" /> Preguntas falladas
          </h2>
          {ready && pending.length > 0 ? (
            <>
              <p className="mt-2 text-sm text-text-muted">Tienes {pending.length} {pending.length === 1 ? "pregunta" : "preguntas"} por repasar de esta categoría.</p>
              <button type="button" onClick={() => startReview(pending, "falladas")} className={`${secondary} mt-4`}>
                Repasar falladas ({pending.length})
              </button>
            </>
          ) : (
            <p className="mt-2 text-sm text-text-muted">No tienes preguntas falladas pendientes. Las que falles en un quiz aparecerán aquí para repasarlas.</p>
          )}
        </section>
      </div>
    );
  }

  if (phase === "run") {
    const q = run[index];
    const correct = selected === q.answer;
    const percent = ((index + (selected !== null ? 1 : 0)) / run.length) * 100;
    const last = index + 1 >= run.length;
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {crumbs}
        <div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span className="font-mono">Pregunta {index + 1} de {run.length}</span>
            <span>{TYPE_LABEL[q.type]}</span>
          </div>
          <div role="progressbar" aria-label="Avance del quiz" aria-valuemin={0} aria-valuemax={run.length} aria-valuenow={index + (selected !== null ? 1 : 0)} className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <section className="rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)]">
          <h1 id={promptId} className="text-lg font-semibold leading-snug text-text">{q.prompt}</h1>
          {q.visual && <RepasoVisual visual={q.visual} hideLabel className="mx-auto mt-4 max-w-xs" />}
          <div className="mt-5">
            <OptionList key={q.id} options={q.options} answer={q.answer} selected={selected} onSelect={choose} labelId={promptId} />
          </div>
          <div role="status" aria-live="polite">
            {selected !== null && (
              <div className={`mt-4 rounded-lg border p-4 text-sm ${correct ? "border-success/40 bg-success-soft" : "border-danger/40 bg-danger-soft"}`}>
                <p className="font-semibold text-text">{correct ? "¡Correcto!" : "Respuesta incorrecta"}</p>
                {!correct && <p className="mt-1 text-text-muted">La respuesta correcta es: <span className="font-medium text-text">{q.answer}</span></p>}
                <p className="mt-1 leading-6 text-text-muted">{q.explanation}</p>
              </div>
            )}
          </div>
        </section>
        <div className="flex justify-end">
          <button ref={nextRef} type="button" onClick={next} disabled={selected === null} className={`${primary} disabled:cursor-not-allowed disabled:opacity-40`}>
            {last ? "Ver resultados" : "Siguiente"} <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const score = results.filter((r) => r.correct).length;
  const wrong = results.filter((r) => !r.correct);
  const pct = Math.round((score / results.length) * 100);
  const message = pct === 100 ? "¡Pleno! Respondiste todo bien." : pct >= 80 ? "¡Muy buen trabajo!" : pct >= 50 ? "Vas por buen camino." : "Buen comienzo: repasar es parte de aprender.";
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {crumbs}
      <section className="rounded-2xl border border-border bg-gradient-to-br from-surface to-primary/10 p-6 text-center" aria-live="polite">
        <Trophy className="mx-auto size-8 text-accent" aria-hidden="true" />
        <h1 className="mt-2 text-sm font-semibold uppercase tracking-wide text-text-muted">Resultado</h1>
        <p className="mt-2 text-5xl font-bold text-text">{score}<span className="text-2xl text-text-muted"> / {results.length}</span></p>
        <p className="mt-1 text-sm text-text-muted">{pct} % de aciertos</p>
        <p className="mt-3 font-medium text-text">{message}</p>
        {newBadges.length > 0 && (
          <p className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-accent-soft px-4 py-1.5 text-sm font-medium text-accent">
            <Trophy className="size-4" aria-hidden="true" /> Nueva {newBadges.length === 1 ? "insignia" : "insignias"}: {newBadges.join(", ")}
          </p>
        )}
        {mode === "falladas" || mode === "custom" ? (
          <p className="mt-3 text-xs text-text-faint">Los repasos de falladas no cambian tu mejor puntaje.</p>
        ) : null}
      </section>

      <section aria-labelledby="quiz-repasar">
        <h2 id="quiz-repasar" className="flex items-center gap-2 text-lg font-semibold text-text">
          <ListChecks className="size-5 text-accent" aria-hidden="true" /> Respuestas para repasar
        </h2>
        {wrong.length === 0 ? (
          <p className="mt-3 rounded-lg border border-success/40 bg-success-soft p-4 text-sm text-text">No tienes respuestas por repasar en este intento. ¡Excelente!</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {wrong.map(({ question, chosen }) => (
              <li key={question.id} className="rounded-xl border border-border bg-surface p-4">
                <p className="text-sm font-semibold text-text">{question.prompt}</p>
                {question.visual && <RepasoVisual visual={question.visual} hideLabel caption={false} className="mt-3 max-w-[12rem]" />}
                <p className="mt-3 flex items-start gap-2 text-sm text-text-muted"><X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" /><span>Tu respuesta: {chosen}</span></p>
                <p className="mt-1 flex items-start gap-2 text-sm text-text"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /><span>Correcta: {question.answer}</span></p>
                <p className="mt-2 text-sm leading-6 text-text-muted">{question.explanation}</p>
                <Link href={`/repaso/${category.id}/${question.cardId}`} className="mt-2 inline-block text-sm font-semibold text-accent hover:underline">
                  Ver ficha: {cardNames[question.cardId]}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={() => (mode === "falladas" || mode === "custom" ? startReview(mode === "custom" ? run : pending.length ? pending : run, mode) : start(mode as QuizSize))}
          className={primary}
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Volver a intentar
        </button>
        {wrong.length > 0 && (
          <button type="button" onClick={() => startReview(wrong.map((r) => r.question), "custom")} className={secondary}>
            Repasar solo las falladas ({wrong.length})
          </button>
        )}
        <button type="button" onClick={() => setPhase("setup")} className={secondary}>Cambiar cantidad</button>
        <Link href={`/repaso/${category.id}`} className={secondary}>Volver a la categoría</Link>
      </div>
    </div>
  );
}
