import { useId } from "react";
import { getVisual, type Shape } from "@/lib/repaso/visuals";

// Redondea decimales: Math.cos/sin pueden diferir en el último dígito entre
// servidor y navegador y provocarían avisos de hidratación.
const r2 = (n?: number) => (n === undefined ? undefined : Math.round(n * 100) / 100);
const rs = (t?: string) => t?.replace(/-?\d+\.\d+/g, (m) => String(Math.round(parseFloat(m) * 100) / 100));

function renderShape(raw: Shape, key: number) {
  const s: Shape = {
    ...raw,
    x: r2(raw.x), y: r2(raw.y), r: r2(raw.r), rx: r2(raw.rx), ry: r2(raw.ry), w: r2(raw.w), h: r2(raw.h),
    x1: r2(raw.x1), y1: r2(raw.y1), x2: r2(raw.x2), y2: r2(raw.y2),
    d: rs(raw.d), tf: rs(raw.tf),
  };
  const common = {
    fill: s.fill ?? "none",
    stroke: s.stroke,
    strokeWidth: s.sw,
    opacity: s.op,
    strokeDasharray: s.dash,
    strokeLinecap: s.round ? ("round" as const) : undefined,
    strokeLinejoin: s.round ? ("round" as const) : undefined,
    transform: s.tf,
  };
  switch (s.t) {
    case "c":
      return <circle key={key} cx={s.x} cy={s.y} r={s.r} {...common} />;
    case "e":
      return <ellipse key={key} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} {...common} />;
    case "r":
      return <rect key={key} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...common} />;
    case "p":
      return <path key={key} d={s.d} {...common} />;
    case "l":
      return <line key={key} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...common} />;
    case "t":
      return (
        <text key={key} x={s.x} y={s.y} fontSize={s.size} fill={s.fill} textAnchor="middle" fontWeight={600} fontFamily="ui-sans-serif, system-ui, sans-serif">
          {s.text}
        </text>
      );
  }
}

/**
 * Ilustración esquemática (SVG) de una ficha de Repaso. Nunca se presenta
 * como fotografía: lleva siempre la etiqueta "Ilustración esquemática".
 * Con `hideLabel` (preguntas de reconocimiento) no se muestra ni se anuncia
 * la descripción, porque revelaría la respuesta.
 */
export function RepasoVisual({
  visual,
  hideLabel = false,
  decorative = false,
  caption = true,
  className = "",
}: {
  visual: string;
  hideLabel?: boolean;
  /** Miniaturas dentro de listas: se ocultan a lectores de pantalla (el texto ya describe la ficha). */
  decorative?: boolean;
  caption?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const v = getVisual(visual);
  if (!v) return null;
  const clip = `clip-${uid}`;
  return (
    <figure className={`m-0 ${className}`}>
      <svg
        viewBox="0 0 200 150"
        role={decorative ? undefined : "img"}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : hideLabel ? "Ilustración esquemática (pregunta de reconocimiento visual)" : `Ilustración esquemática: ${v.label}`}
        className="block h-auto w-full overflow-hidden rounded-lg border border-border"
      >
        {v.scene === "field" ? (
          <>
            <rect width="200" height="150" fill="#12151c" />
            <defs>
              <clipPath id={clip}>
                <circle cx="100" cy="75" r="70" />
              </clipPath>
            </defs>
            <circle cx="100" cy="75" r="70" fill={v.bg} />
            <g clipPath={`url(#${clip})`}>{v.shapes.map(renderShape)}</g>
            <circle cx="100" cy="75" r="70" fill="none" stroke="#2a3140" strokeWidth="3" />
          </>
        ) : (
          <>
            <rect width="200" height="150" fill={v.bg} />
            {v.shapes.map(renderShape)}
          </>
        )}
      </svg>
      {caption && <figcaption className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
        <span className="rounded-full bg-surface-2 px-2 py-0.5 font-medium text-text-muted">Ilustración esquemática</span>
        {!hideLabel && <span>{v.label}</span>}
      </figcaption>}
    </figure>
  );
}
