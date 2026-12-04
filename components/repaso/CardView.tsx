"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Eye, Info, KeyRound, Lightbulb, RotateCcw, Target } from "lucide-react";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { OptionList } from "@/components/repaso/OptionList";
import { RepasoVisual } from "@/components/repaso/RepasoVisual";
import { useRepasoProgress } from "@/components/repaso/useRepasoProgress";
import { markSeen } from "@/lib/repaso/progress";
import type { RepasoCard, RepasoCategoryId } from "@/lib/repaso/types";

interface NavTarget {
  id: string;
  name: string;
}

/** Pregunta de práctica de la ficha: da respuesta inmediata y no cuenta para el quiz. */
function InlineQuestion({ card }: { card: RepasoCard }) {
  const labelId = useId();
  const [selected, setSelected] = useState<string | null>(null);
  // El orden de las opciones es fijo por ficha (sin aleatoriedad) para evitar diferencias de hidratación.
  const options = [card.question.answer, ...card.question.wrong]
    .map((option, i) => ({ option, key: (i * 7 + card.id.length * 3) % 11 }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.option);
  const correct = selected === card.question.answer;

  return (
    <section aria-labelledby={labelId} className="rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)]">
      <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wide text-accent">
        <Target className="size-3.5" aria-hidden="true" /> Ponte a prueba
      </p>
      <h2 id={labelId} className="mt-2 text-base font-semibold text-text">{card.question.prompt}</h2>
      <div className="mt-4">
        <OptionList options={options} answer={card.question.answer} selected={selected} onSelect={setSelected} labelId={labelId} />
      </div>
      <div role="status" aria-live="polite">
        {selected !== null && (
          <div className={`mt-4 rounded-lg border p-4 text-sm ${correct ? "border-success/40 bg-success-soft" : "border-danger/40 bg-danger-soft"}`}>
            <p className="font-semibold text-text">{correct ? "¡Correcto!" : "Todavía no."}</p>
            <p className="mt-1 leading-6 text-text-muted">{card.question.explanation}</p>
            <button type="button" onClick={() => setSelected(null)} className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
              <RotateCcw className="size-3.5" aria-hidden="true" /> Intentarlo de nuevo
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function CardView({
  categoryId,
  categoryName,
  card,
  position,
  total,
  prev,
  next,
}: {
  categoryId: RepasoCategoryId;
  categoryName: string;
  card: RepasoCard;
  position: number;
  total: number;
  prev: NavTarget | null;
  next: NavTarget | null;
}) {
  const { progress, ready, update } = useRepasoProgress();

  useEffect(() => {
    update((p) => markSeen(p, categoryId, card.id));
  }, [update, categoryId, card.id]);

  const isSeen = ready && progress.seen.includes(`${categoryId}/${card.id}`);
  const link = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border-strong bg-surface-2 px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:border-accent hover:text-accent";
  const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover";

  return (
    <article className="space-y-6">
      <div>
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: "Repaso", href: "/repaso" },
            { label: categoryName, href: `/repaso/${categoryId}` },
            { label: card.abbr ?? card.name },
          ]}
        />
        <p className="mt-4 font-mono text-xs text-text-faint" aria-label={`Ficha ${position} de ${total}`}>
          FICHA {position} / {total}
          {isSeen && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-sans text-xs font-medium text-success">
              <Check className="size-3" aria-hidden="true" /> Revisada
            </span>
          )}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-text sm:text-3xl">{card.name}</h1>
        {card.abbr && <p className="mt-1 font-mono text-sm text-accent">{card.abbr}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <div className="space-y-4 lg:sticky lg:top-24">
          <RepasoVisual visual={card.visual} className="rounded-xl border border-border bg-surface p-3" />
          <div className="rounded-lg border border-border bg-surface-2/50 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
              <Eye className="size-3.5" aria-hidden="true" /> Referencia visual
            </p>
            <p className="mt-2 text-sm leading-6 text-text">{card.visualRef}</p>
            <p className="mt-2 text-xs leading-5 text-text-faint">
              El dibujo es un esquema simplificado, no una fotografía. Para ver imágenes reales, busca esta referencia en un atlas de laboratorio.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface p-5 shadow-[var(--ldx-shadow)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-text-muted">Qué es</h2>
            <p className="mt-2 text-sm leading-6 text-text">{card.summary}</p>
            <h2 className="mt-5 text-xs font-semibold uppercase tracking-wide text-text-muted">Para qué sirve</h2>
            <p className="mt-2 text-sm leading-6 text-text">{card.usefulness}</p>
          </section>

          <section className="rounded-xl border border-accent/30 bg-accent-soft p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
              <KeyRound className="size-3.5" aria-hidden="true" /> Idea clave
            </h2>
            <p className="mt-2 text-base font-medium leading-6 text-text">{card.keyIdea}</p>
          </section>

          {card.table && (
            <section className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[20rem] text-left text-sm">
                  <caption className="border-b border-border bg-surface-2/60 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {card.table.title}
                  </caption>
                  <thead>
                    <tr className="border-b border-border text-xs text-text-muted">
                      {card.table.headers.map((header) => (
                        <th key={header} scope="col" className="px-4 py-2 font-medium">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {card.table.rows.map((row) => (
                      <tr key={row.join("|")} className="border-b border-border last:border-0">
                        {row.map((cell, i) => (
                          <td key={i} className={`px-4 py-2.5 ${i === 0 ? "font-medium text-text" : "text-text-muted"}`}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="flex gap-2 border-t border-border px-4 py-3 text-xs text-text-faint">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {card.table.note ?? "Ejemplo educativo; no es un resultado clínico. Los valores y la lectura varían según el método y el laboratorio."}
              </p>
            </section>
          )}

          <InlineQuestion key={card.id} card={card} />
        </div>
      </div>

      <nav aria-label="Navegar entre fichas" className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        {prev ? (
          <Link href={`/repaso/${categoryId}/${prev.id}`} className={link}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="min-w-0 truncate">Anterior: {prev.name}</span>
          </Link>
        ) : (
          <Link href={`/repaso/${categoryId}`} className={link}>
            <ArrowLeft className="size-4" aria-hidden="true" /> Todas las fichas
          </Link>
        )}
        {next ? (
          <Link href={`/repaso/${categoryId}/${next.id}`} className={primary}>
            <span className="min-w-0 truncate">Siguiente: {next.name}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <Link href={`/repaso/${categoryId}/quiz`} className={primary}>
            <Lightbulb className="size-4" aria-hidden="true" /> Hacer el quiz de {categoryName}
          </Link>
        )}
      </nav>
    </article>
  );
}
