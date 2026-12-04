"use client";

import Link from "next/link";
import { ArrowRight, Award, BookOpenCheck, Flame, Lock, RotateCcw, Trophy } from "lucide-react";
import { Badge as Pill } from "@/components/ui/Badge";
import { CategoryIcon } from "@/components/repaso/categoryIcons";
import { useRepasoProgress } from "@/components/repaso/useRepasoProgress";
import { computeBadges, streak } from "@/lib/repaso/progress";
import type { RepasoCategoryId } from "@/lib/repaso/types";

export interface CategorySummary {
  id: RepasoCategoryId;
  name: string;
  description: string;
  icon: string;
  cardIds: string[];
  questionIds: string[];
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${value}%` }} />
    </div>
  );
}

export function RepasoHub({ categories }: { categories: CategorySummary[] }) {
  const { progress, ready, corrupted, storageOk, reset } = useRepasoProgress();

  const totalCards = categories.reduce((n, c) => n + c.cardIds.length, 0);
  const seenCards = categories.reduce((n, c) => n + c.cardIds.filter((id) => progress.seen.includes(`${c.id}/${id}`)).length, 0);
  const days = streak(progress.days);
  const badges = computeBadges(
    progress,
    categories.map((c) => ({ id: c.id, cards: c.cardIds.map((id) => ({ id })) })),
  );
  const earned = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-primary/10 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-accent">Aprende a tu ritmo</p>
            <h1 className="mt-2 text-3xl font-semibold text-text sm:text-4xl">Repaso</h1>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              Fichas breves con ilustraciones, preguntas para practicar y un quiz al final de cada categoría. Es material de estudio: no sirve para diagnosticar ni para tomar decisiones médicas.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-warning" aria-live="polite">
            <Flame className="size-5" aria-hidden="true" />
            <span className="text-2xl font-bold">{ready ? days : "–"}</span>
            <span className="text-xs leading-tight">{days === 1 ? "día" : "días"}<br />de racha</span>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-3 text-center sm:max-w-lg">
          <div className="rounded-lg border border-border bg-bg-raised/60 p-3">
            <dt className="text-xs text-text-muted">Fichas</dt>
            <dd className="mt-1 text-lg font-semibold text-text">{ready ? `${seenCards}/${totalCards}` : "–"}</dd>
          </div>
          <div className="rounded-lg border border-border bg-bg-raised/60 p-3">
            <dt className="text-xs text-text-muted">Quizzes</dt>
            <dd className="mt-1 text-lg font-semibold text-text">{ready ? progress.quizzesDone : "–"}</dd>
          </div>
          <div className="rounded-lg border border-border bg-bg-raised/60 p-3">
            <dt className="text-xs text-text-muted">Insignias</dt>
            <dd className="mt-1 text-lg font-semibold text-text">{ready ? `${earned}/${badges.length}` : "–"}</dd>
          </div>
        </dl>
        {ready && !storageOk && (
          <p className="mt-4 rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs text-text-muted" role="status">
            Tu navegador no permite guardar datos en este dispositivo. Puedes estudiar con normalidad, pero tu progreso se perderá al cerrar la página.
          </p>
        )}
        {ready && corrupted && (
          <p className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs text-text-muted" role="status">
            No se pudo leer tu progreso guardado, así que se muestra vacío.
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
              <RotateCcw className="size-3.5" aria-hidden="true" /> Empezar de cero
            </button>
          </p>
        )}
      </section>

      <section aria-labelledby="repaso-categorias">
        <h2 id="repaso-categorias" className="text-lg font-semibold text-text">Elige una categoría</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
                      const seen = category.cardIds.filter((id) => progress.seen.includes(`${category.id}/${id}`)).length;
            const best = progress.best[category.id];
            const pending = category.questionIds.filter((id) => progress.missed.includes(id)).length;
            const percent = category.cardIds.length ? (seen / category.cardIds.length) * 100 : 0;
            return (
              <Link
                key={category.id}
                href={`/repaso/${category.id}`}
                className="group flex min-h-full flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)] transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <CategoryIcon name={category.icon} className="size-5" />
                  </span>
                  {ready && best && <Pill tone="success">Mejor quiz: {Math.round((best.score / best.total) * 100)} %</Pill>}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-text">{category.name}</h3>
                  <p className="mt-1 text-sm text-text-muted">{category.description}</p>
                </div>
                <div className="mt-auto space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>{ready ? `${seen} de ${category.cardIds.length} fichas revisadas` : `${category.cardIds.length} fichas`}</span>
                    {ready && pending > 0 && <span className="font-medium text-warning">{pending} por repasar</span>}
                  </div>
                  <ProgressBar value={ready ? percent : 0} label={`Progreso en ${category.name}`} />
                  <span className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-accent">
                    {seen === 0 ? "Empezar" : seen === category.cardIds.length ? "Hacer el quiz" : "Continuar"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="repaso-insignias" className="rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center gap-2">
          <Award className="size-4 text-accent" aria-hidden="true" />
          <h2 id="repaso-insignias" className="text-base font-semibold text-text">Insignias</h2>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((badge) => (
            <li key={badge.id} className={`flex items-start gap-3 rounded-lg border p-3 ${ready && badge.earned ? "border-accent/40 bg-accent-soft" : "border-border bg-surface-2/50"}`}>
              <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${ready && badge.earned ? "bg-accent text-white" : "bg-surface-2 text-text-faint"}`}>
                {ready && badge.earned ? <Trophy className="size-4" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
              </span>
              <span>
                <span className="block text-sm font-medium text-text">{badge.label}</span>
                <span className="block text-xs text-text-muted">{badge.description}</span>
                <span className="sr-only">{ready && badge.earned ? "Conseguida" : "Bloqueada"}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-xs text-text-faint">
          <BookOpenCheck className="size-3.5" aria-hidden="true" />
          Tu progreso se guarda en este dispositivo. La racha cuenta los días en que estudias; equivocarte no la rompe.
        </p>
      </section>
    </div>
  );
}
