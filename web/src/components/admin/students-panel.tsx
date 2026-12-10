"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArchiveIcon, ArchiveRestoreIcon, PencilIcon, PlusIcon, SearchIcon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { setStudentArchived } from "@/lib/admin/actions";
import type { Student } from "@/lib/data/types";
import { normalize } from "@/lib/utils";
import { StudentDialog } from "./student-dialog";
import { useAction } from "./use-action";
import type { AdminStudent } from "./types";

const PAGE = 30;

export function StudentsPanel({
  ecole,
  students,
  archived,
}: {
  ecole: string;
  students: AdminStudent[];
  archived: Student[];
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<AdminStudent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { pending, run } = useAction();

  const filtered = useMemo(() => {
    const q = normalize(query);
    return students.filter((s) => !q || normalize(`${s.firstName} ${s.lastName} ${s.promo}`).includes(q));
  }, [students, query]);

  const open = (s: AdminStudent | null) => {
    setEditing(s);
    setDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border bg-background px-3 shadow-xs focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring">
          <SearchIcon className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            aria-label="Rechercher un élève"
            placeholder="Rechercher un élève…"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <Button onClick={() => open(null)}>
          <PlusIcon /> Ajouter un élève
        </Button>
      </div>

      <Card className="gap-0 overflow-hidden p-0">
        <p className="border-b px-4 py-2.5 text-xs text-muted-foreground" aria-live="polite">
          {filtered.length} élève{filtered.length > 1 ? "s" : ""} actif{filtered.length > 1 ? "s" : ""}
        </p>
        <ul className="divide-y">
          {filtered.slice(0, limit).map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
              <StudentAvatar firstName={s.firstName} lastName={s.lastName} color={s.color} size="sm" />
              <div className="min-w-0 flex-1">
                <Link href={`/${ecole}/eleve/${s.id}`} className="truncate text-sm font-medium hover:underline">
                  {s.firstName} {s.lastName}
                </Link>
                <p className="text-xs text-muted-foreground">
                  Promo {s.promo} · {s.parrains} parrain{s.parrains > 1 ? "s" : ""} · {s.filleuls} filleul
                  {s.filleuls > 1 ? "s" : ""}
                </p>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${s.firstName} ${s.lastName}`} onClick={() => open(s)}>
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={pending}
                aria-label={`Archiver ${s.firstName} ${s.lastName}`}
                title="Archiver (réversible)"
                onClick={() => run(() => setStudentArchived(ecole, s.id, true))}
              >
                <ArchiveIcon />
              </Button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted-foreground">Aucun élève ne correspond à la recherche.</li>
          )}
        </ul>
        {filtered.length > limit && (
          <div className="border-t p-2 text-center">
            <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
              Afficher plus ({filtered.length - limit} restants)
            </Button>
          </div>
        )}
      </Card>

      {archived.length > 0 && (
        <section aria-labelledby="archives" className="flex flex-col gap-2">
          <h2 id="archives" className="text-sm font-medium">
            Archivés <span className="text-muted-foreground">({archived.length})</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Un élève archivé disparaît du réseau avec ses liens, sans rien supprimer. Restaure-le pour le faire réapparaître.
          </p>
          <Card className="gap-0 p-0">
            <ul className="divide-y">
              {archived.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {s.firstName} {s.lastName} · Promo {s.promo}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => setStudentArchived(ecole, s.id, false))}
                  >
                    <ArchiveRestoreIcon /> Restaurer
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      <StudentDialog ecole={ecole} student={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
