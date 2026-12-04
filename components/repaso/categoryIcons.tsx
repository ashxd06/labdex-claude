import { Bug, Orbit, Sprout, TestTubes, Virus, Worm } from "lucide-react";

/** Ícono de una categoría de Repaso (por nombre), con TestTubes como respaldo. */
export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "bug":
      return <Bug className={className} aria-hidden="true" />;
    case "virus":
      return <Virus className={className} aria-hidden="true" />;
    case "worm":
      return <Worm className={className} aria-hidden="true" />;
    case "sprout":
      return <Sprout className={className} aria-hidden="true" />;
    case "orbit":
      return <Orbit className={className} aria-hidden="true" />;
    default:
      return <TestTubes className={className} aria-hidden="true" />;
  }
}
