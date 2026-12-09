import { StudentAvatar } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { familyName, type Family } from "@/lib/data/families";

export function FamilyList({ families, ecole }: { families: Family[]; ecole: string }) {
  const max = families[0]?.members.length ?? 1;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Plus grandes familles</CardTitle>
        <CardDescription>Chaque famille garde sa couleur partout dans l’application.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {families.map((f) => (
            <li key={f.id}>
              <Link
                href={`/${ecole}/explorer?focus=${f.founder.id}`}
                className="flex items-center gap-4 rounded-lg px-2 py-2.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring"
              >
              <div className="hidden w-[120px] shrink-0 -space-x-2 sm:flex">

                {f.members.slice(0, 4).map((m) => (
                  <StudentAvatar key={m.id} firstName={m.firstName} lastName={m.lastName} color={f.color} size="md" className="text-[11px]" />
                ))}
              </div>
              <StudentAvatar
                firstName={f.founder.firstName}
                lastName={f.founder.lastName}
                color={f.color}
                className="sm:hidden"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {familyName(f)}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Fondée par {f.founder.firstName} {f.founder.lastName} · promo {f.founder.promo}
                </p>
              </div>
              <div className="hidden w-32 sm:block" aria-hidden>
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${(f.members.length / max) * 100}%`, background: f.color }}
                  />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums">{f.members.length}</p>
                <p className="text-[11px] text-muted-foreground">
                  {f.generations} génération{f.generations > 1 ? "s" : ""}
                </p>
              </div>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
