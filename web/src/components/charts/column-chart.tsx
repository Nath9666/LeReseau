"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ColumnDatum {
  key: string;
  label: string;
  value: number;
  detail?: string;
}

/** Colonnes verticales, une seule série, valeur sur le chapeau. */
export function ColumnChart({ data, height = 200 }: { data: ColumnDatum[]; height?: number }) {
  const top = Math.max(1, ...data.map((d) => d.value));
  const [active, setActive] = useState<string | null>(null);
  return (
    <div>
      <div className="relative flex items-end gap-0.5 border-b" style={{ height }}>
        {data.map((d) => (
          <div
            key={d.key}
            role="img"
            tabIndex={0}
            onPointerEnter={() => setActive(d.key)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(d.key)}
            onBlur={() => setActive(null)}
            aria-label={`${d.label} : ${d.value}${d.detail ? `. ${d.detail}` : ""}`}
            className="group relative flex h-full flex-1 flex-col items-center justify-end rounded-t-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <span className="mb-1 text-xs font-medium tabular-nums" aria-hidden>
              {d.value}
            </span>
            <span
              aria-hidden
              className={cn(
                "w-full max-w-6 rounded-t-[4px] bg-primary transition-opacity",
                active && active !== d.key && "opacity-50",
              )}
              style={{ height: `calc((100% - 1.5rem) * ${d.value / top})`, minHeight: d.value ? 2 : 0 }}
            />
            {active === d.key && d.detail && (
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow-md"
              >
                {d.detail}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-0.5" aria-hidden>
        {data.map((d) => (
          <span key={d.key} className="flex-1 text-center text-xs text-muted-foreground tabular-nums">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
