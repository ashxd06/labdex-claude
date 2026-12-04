"use client";

import Link from "next/link";
import { ArrowRight, Check, Info, RotateCcw } from "lucide-react";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { RepasoVisual } from "@/components/repaso/RepasoVisual";
import { CategoryIcon } from "@/components/repaso/categoryIcons";
import { useRepasoProgress } from "@/components/repaso/useRepasoProgress";
import type { RepasoCategoryId } from "@/lib/repaso/types";

export interface CategoryCardSummary {
  id: string;
  name: string;
  abbr?: string;
  summary: string;
  visual: string;
}

export function CategoryView({
  category,
  cards,
  questionIds,
}: {
  category: { id: RepasoCategoryId; name: string; description: string; icon: string; note?: string };
  cards: CategoryCardSummary[];
  questionIds: string[];
}) {
  const { progress, ready } = useRepasoProgress();
  const seen = cards.filter((card) => progress.seen.includes(`${category.id}/${card.id}`)).length;
  const percent = cards.length ? (seen / cards.length) * 100 : 0;
  const allSeen = ready && seen === cards.length;
  const pending = questionIds.filter((id) => progress.missed.includes(id)).length;
  const best = progress.best[category.id];
  const firstUnseen = cards.find((card) => !progress.seen.includes(`${category.id}/${card.id}`)) ?? cards[0];

  const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover";
  const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border-strong bg-surface-2 px-5 py-2.5 text-sm font-semibold text-text transition-colors hover:border-accent hover:text-accent";

  return (
    <div className="space-y-8">
      <div>
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Repaso", href: "/repaso" }, { label: category.name }]} />
        <div className="mt-4 flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <CategoryIcon name={category.icon} className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold text-text sm:text-3xl">{category.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-text-muted">{category.description}</p>
          </div>
        </div>
        {category.note && (
          <p className="mt-4 flex gap-2 rounded-lg border border-border bg-surface-2/60 p-3 text-xs leading-5 text-text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            {category.note}
          </p>
        )}
      </div>

      <section aria-labelledby="cat-progreso" className="rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="cat-progreso" className="text-base font-semibold text-text">
              {ready ? `Has revisado ${seen} de ${cards.length} fichas` : `${cards.length} fichas`}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {allSeen ? "¡Ya puedes poner a prueba lo aprendido con el quiz de la categoría!" : "Revisa las fichas y, al terminar, haz el quiz final de esta categoría."}
              {ready && best ? ` Tu mejor quiz: ${best.score} de ${best.total}.` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!allSeen && ready && (
              <Link href={`/repaso/${category.id}/${firstUnseen.id}`} className={primary}>
                {seen === 0 ? "Empezar" : "Continuar"} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
            <Link href={`/repaso/${category.id}/quiz`} className={allSeen ? primary : secondary}>
              Hacer el quiz
            </Link>
            {ready && pending > 0 && (
              <Link href={`/repaso/${category.id}/quiz`} className={secondary}>
                <RotateCcw className="size-4" aria-hidden="true" /> Repasar falladas ({pending})
              </Link>
            )}
          </div>
        </div>
        <div role="progressbar" aria-label={`Fichas revisadas en ${category.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ready ? percent : 0)} className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${ready ? percent : 0}%` }} />
        </div>
      </section>

      <section aria-labelledby="cat-fichas">
        <h2 id="cat-fichas" className="text-lg font-semibold text-text">Fichas</h2>
        {cards.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border p-8 text-center text-sm text-text-muted">Esta categoría todavía no tiene fichas.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const isSeen = ready && progress.seen.includes(`${category.id}/${card.id}`);
              return (
                <li key={card.id}>
                  <Link
                    href={`/repaso/${category.id}/${card.id}`}
                    className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-[var(--ldx-shadow)] transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                  >
                    <RepasoVisual visual={card.visual} decorative caption={false} />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-text">{card.name}</h3>
                        {card.abbr && <p className="mt-0.5 font-mono text-xs text-accent">{card.abbr}</p>}
                      </div>
                      {isSeen && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                          <Check className="size-3" aria-hidden="true" /> Revisada
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-3 text-sm text-text-muted">{card.summary}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
