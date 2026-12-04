"use client";

import Link from "next/link";

export default function RepasoError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border border-danger/40 bg-danger-soft p-10 text-center">
      <h1 className="text-xl font-semibold text-text">Algo salió mal en Repaso</h1>
      <p className="mt-2 text-sm text-text-muted">Puedes intentarlo de nuevo. Tu progreso guardado no se ha perdido.</p>
      <div className="mt-5 flex justify-center gap-3">
        <button type="button" onClick={reset} className="min-h-11 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">
          Reintentar
        </button>
        <Link href="/repaso" className="inline-flex min-h-11 items-center rounded-md border border-border-strong px-5 py-2.5 text-sm font-semibold text-text">
          Ir al inicio de Repaso
        </Link>
      </div>
    </div>
  );
}
