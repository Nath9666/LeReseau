"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, Link2Icon, SearchIcon, Trash2Icon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { addRelation, removeRelation } from "@/lib/admin/actions";
import { checkRelation } from "@/lib/admin/validation";
import { normalize } from "@/lib/utils";
import { StudentPicker } from "./student-picker";
import { useAction } from "./use-action";
import type { AdminRelation, AdminStudent } from "./types";

const PAGE = 30;

export function LinksPanel({
  ecole,
  students,
  relations,
}: {
  ecole: string;
  students: AdminStudent[];
  relations: AdminRelation[];
}) {
  const [parrain, setParrain] = useState<string | null>(null);
  const [filleul, setFilleul] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const { pending, run } = useAction();

  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const problem = parrain && filleul ? checkRelation(relations, parrain, filleul) : null;

  const rows = useMemo(() => {
    const q = normalize(query);
    return relations
      .map((r) => ({ ...r, parrain: byId.get(r.parrainId)!, filleul: byId.get(r.filleulId)! }))
      .filter((r) => r.parrain && r.filleul)
      .filter(
        (r) =>
          !q ||
          normalize(`${r.parrain.firstName} ${r.parrain.lastName} ${r.filleul.firstName} ${r.filleul.lastName}`).includes(q),
      )
      .sort((a, b) => b.filleul.promo.localeCompare(a.filleul.promo) || a.filleul.lastName.localeCompare(b.filleul.lastName, "fr"));
  }, [relations, byId, query]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-4 sm:p-5">
        <form
          className="grid gap-4 md:grid-cols-[1fr_auto_1fr_auto] md:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!parrain || !filleul || problem) return;
            run(() => addRelation(ecole, parrain, filleul), () => setFilleul(null));
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="pick-parrain">Parrain ou marraine</Label>
            <StudentPicker id="pick-parrain" students={students} value={parrain} onChange={setParrain} placeholder="Choisir un élève" exclude={filleul} />
          </div>
          <ArrowRightIcon aria-hidden className="mx-auto hidden size-4 text-muted-foreground md:mb-2.5 md:block" />
          <div className="grid gap-2">
            <Label htmlFor="pick-filleul">Filleul ou filleule</Label>
            <StudentPicker id="pick-filleul" students={students} value={filleul} onChange={setFilleul} placeholder="Choisir un élève" exclude={parrain} />
          </div>
          <Button type="submit" disabled={!parrain || !filleul || Boolean(problem) || pending}>
            <Link2Icon /> Lier
          </Button>
        </form>
        {problem && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {problem}
          </p>
        )}
      </Card>

      <div className="flex flex-col gap-3">
        <div className="flex h-9 items-center gap-2 rounded-lg border bg-background px-3 shadow-xs focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring">
          <SearchIcon className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            aria-label="Rechercher un lien"
            placeholder="Rechercher un lien par nom…"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <Card className="gap-0 overflow-hidden p-0">
          <p className="border-b px-4 py-2.5 text-xs text-muted-foreground" aria-live="polite">
            {rows.length} lien{rows.length > 1 ? "s" : ""}
          </p>
          <ul className="divide-y">
            {rows.slice(0, limit).map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <Person s={r.parrain} />
                <ArrowRightIcon aria-label="parraine" className="size-4 shrink-0 text-muted-foreground" />
                <Person s={r.filleul} />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto"
                  disabled={pending}
                  aria-label={`Supprimer le lien ${r.parrain.firstName} ${r.parrain.lastName} vers ${r.filleul.firstName} ${r.filleul.lastName}`}
                  onClick={() => run(() => removeRelation(ecole, r.id))}
                >
                  <Trash2Icon />
                </Button>
              </li>
            ))}
            {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted-foreground">Aucun lien trouvé.</li>}
          </ul>
          {rows.length > limit && (
            <div className="border-t p-2 text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Afficher plus ({rows.length - limit} restants)
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Person({ s }: { s: AdminStudent }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <StudentAvatar size="sm" firstName={s.firstName} lastName={s.lastName} color={s.color} />
      <span className="min-w-0">
        <span className="block truncate font-medium">
          {s.firstName} {s.lastName}
        </span>
        <span className="block text-xs text-muted-foreground">{s.promo}</span>
      </span>
    </span>
  );
}
