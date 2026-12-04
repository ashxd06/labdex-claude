import Link from "next/link";

export default function RepasoNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-dashed border-border p-10 text-center">
      <h1 className="text-xl font-semibold text-text">No encontramos esa ficha</h1>
      <p className="mt-2 text-sm text-text-muted">Puede que el enlace esté incompleto o que la ficha ya no exista.</p>
      <Link href="/repaso" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">
        Volver a Repaso
      </Link>
    </div>
  );
}
