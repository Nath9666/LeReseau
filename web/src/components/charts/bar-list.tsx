"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Texte affiché au bout de la barre (par défaut la valeur). */
  display?: string;
  /** Pastille d'identité à côté du libellé (ex. couleur de famille). */
  swatch?: string;
  /** Détail affiché au survol et au focus. */
  detail?: string;
}

/**
 * Barres horizontales, une seule série : barres fines, bout arrondi,
 * valeur au bout, détail au survol ou au focus clavier.
 */
export function BarList({ data, max, unit }: { data: BarDatum[]; max?: number; unit?: string }) {
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  const [active, setActive] = useState<string | null>(null);
  return (
    <ul className="flex flex-col gap-1">
      {data.map((d) => (
        <li key={d.key}>
          <div
            tabIndex={0}
            onPointerEnter={() => setActive(d.key)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(d.key)}
            onBlur={() => setActive(null)}
            aria-label={`${d.label} : ${d.display ?? d.value}${unit ? ` ${unit}` : ""}${d.detail ? `. ${d.detail}` : ""}`}
            className="relative grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 rounded-md px-1 py-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:grid-cols-[minmax(0,11rem)_1fr]"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm">
              {d.swatch && <span className="size-2 shrink-0 rounded-full" style={{ background: d.swatch }} aria-hidden />}
              <span className="truncate">{d.label}</span>
            </span>
            <span className="flex items-center gap-2" aria-hidden>
              <span
                className={cn("h-[18px] rounded-r-[4px] bg-primary transition-opacity", active && active !== d.key && "opacity-50")}
                style={{ width: `max(2px, calc((100% - 3.5rem) * ${d.value / top}))` }}
              />
              <span className="text-sm font-medium tabular-nums">{d.display ?? d.value}</span>
            </span>
            {active === d.key && d.detail && (
              <span
                role="tooltip"
                className="pointer-events-none absolute -top-8 left-[9rem] z-10 rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow-md sm:left-[11rem]"
              >
                {d.detail}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
