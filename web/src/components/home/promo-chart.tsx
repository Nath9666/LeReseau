import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Barres horizontales simples : nombre d’élèves par promo. */
export function PromoChart({ counts }: { counts: { promo: string; count: number }[] }) {
  const max = Math.max(1, ...counts.map((c) => c.count));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Élèves par promo</CardTitle>
        <CardDescription>Élèves actifs, toutes familles confondues.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2.5">
          {counts.map(({ promo, count }) => (
            <li key={promo} className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-3 text-sm">
              <span className="text-muted-foreground tabular-nums">{promo}</span>
              <div className="h-2.5 rounded-full bg-muted" aria-hidden>
                <div className="h-2.5 rounded-full bg-primary" style={{ width: `${(count / max) * 100}%` }} />
              </div>
              <span className="text-right font-medium tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
