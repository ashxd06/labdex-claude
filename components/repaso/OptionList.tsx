"use client";

import { Check, X } from "lucide-react";

/**
 * Lista de opciones de una pregunta, con retroalimentación inmediata.
 * El estado correcto/incorrecto no depende solo del color: lleva ícono y
 * texto para lectores de pantalla.
 */
export function OptionList({
  options,
  answer,
  selected,
  onSelect,
  labelId,
}: {
  options: string[];
  answer: string;
  selected: string | null;
  onSelect: (option: string) => void;
  labelId: string;
}) {
  const answered = selected !== null;
  return (
    <div role="group" aria-labelledby={labelId} className="grid gap-2.5">
      {options.map((option, index) => {
        const isAnswer = option === answer;
        const isSelected = option === selected;
        let tone = "border-border bg-surface hover:border-accent hover:bg-surface-2";
        if (answered && isAnswer) tone = "border-success bg-success-soft text-text";
        else if (answered && isSelected) tone = "border-danger bg-danger-soft text-text";
        else if (answered) tone = "border-border bg-surface opacity-60";
        return (
          <button
            key={option}
            type="button"
            disabled={answered}
            aria-pressed={isSelected}
            onClick={() => onSelect(option)}
            className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${tone}`}
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong font-mono text-xs text-text-muted">
              {answered && isAnswer ? <Check className="size-4 text-success" aria-hidden="true" /> : answered && isSelected ? <X className="size-4 text-danger" aria-hidden="true" /> : String.fromCharCode(65 + index)}
            </span>
            <span className="flex-1 leading-snug text-text">{option}</span>
            {answered && isAnswer && <span className="sr-only">Respuesta correcta</span>}
            {answered && isSelected && !isAnswer && <span className="sr-only">Tu respuesta, incorrecta</span>}
          </button>
        );
      })}
    </div>
  );
}
