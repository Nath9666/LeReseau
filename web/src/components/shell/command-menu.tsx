"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { StudentAvatar } from "@/components/ui/avatar";
import { normalize } from "@/lib/utils";
import { NAV_ITEMS, SECONDARY_NAV, navHref } from "./nav-items";

export interface SearchableStudent {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  color: string;
}

/**
 * Recherche globale ⌘K / Ctrl+K : élèves et pages.
 * Recherche insensible aux accents et à la casse.
 */
export function CommandMenu({ students, ecole }: { students: SearchableStudent[]; ecole: string }) {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string, soon?: boolean) => {
    setOpen(false);
    if (soon) {
      toast.info("Cet écran arrive dans une prochaine version.");
      return;
    }
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Rechercher un élève"
        className="group flex h-9 w-9 items-center justify-center gap-2 rounded-lg border bg-muted/50 text-sm text-muted-foreground transition hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none sm:w-full sm:max-w-md sm:justify-start sm:px-3"
      >
        <SearchIcon className="size-4" />
        <span className="hidden flex-1 text-left sm:inline">Rechercher un élève…</span>
        <span className="hidden items-center gap-1 sm:flex">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandMenuBody students={students} ecole={ecole} onSelect={go} />
      </CommandDialog>
    </>
  );
}

function CommandMenuBody({
  students,
  ecole,
  onSelect,
}: {
  students: SearchableStudent[];
  ecole: string;
  onSelect: (href: string, soon?: boolean) => void;
}) {
  // Filtrage maison (shouldFilter=false) : cmdk ignore mal les accents.
  const [query, setQuery] = React.useState("");
  const q = normalize(query);
  const matches = React.useMemo(() => {
    if (!q) return students.slice(0, 6);
    return students
      .filter((s) => normalize(`${s.firstName} ${s.lastName} ${s.promo}`).includes(q) ||
        normalize(`${s.lastName} ${s.firstName}`).includes(q))
      .slice(0, 30);
  }, [q, students]);
  const pages = [...NAV_ITEMS, ...SECONDARY_NAV].filter((p) => !q || normalize(p.label).includes(q));

  return (
    <Command shouldFilter={false} loop>
        <CommandInput value={query} onValueChange={setQuery} placeholder="Nom, prénom ou promo…" />
        <CommandList>
          <CommandEmpty>Aucun résultat pour « {query} ».</CommandEmpty>
          {matches.length > 0 && (
            <CommandGroup heading={q ? "Élèves" : "Suggestions"}>
              {matches.map((s) => (
                <CommandItem key={s.id} value={s.id} onSelect={() => onSelect(`/${ecole}/eleve/${s.id}`, true)}>
                  <StudentAvatar firstName={s.firstName} lastName={s.lastName} color={s.color} size="sm" />
                  <span className="flex-1 truncate">
                    {s.firstName} <span className="font-medium">{s.lastName}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">Promo {s.promo}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {pages.length > 0 && (
            <CommandGroup heading="Pages">
              {pages.map((p) => {
                const Icon = p.icon;
                return (
                  <CommandItem key={p.href} value={`page:${p.href}`} onSelect={() => onSelect(navHref(p, ecole), p.soon)}>
                    <Icon />
                    <span className="flex-1">{p.label}</span>
                    {p.soon && <span className="text-xs text-muted-foreground">Bientôt</span>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
        <div className="flex items-center gap-3 border-t px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> naviguer</span>
          <span className="flex items-center gap-1"><Kbd>↵</Kbd> ouvrir</span>
          <span className="flex items-center gap-1"><Kbd>Échap</Kbd> fermer</span>
        </div>
    </Command>
  );
}
