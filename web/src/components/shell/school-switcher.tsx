"use client";

import Link from "next/link";
import { CheckIcon, ChevronsUpDownIcon, SchoolIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { School } from "@/lib/data/types";

/** Sélecteur d'école, en haut de la barre latérale. */
export function SchoolSwitcher({ current, schools }: { current: School; schools: School[] }) {
  const single = schools.length <= 1;
  const card = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
        <SchoolIcon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[11px] text-muted-foreground">École</span>
        <span className="block truncate text-sm font-medium">{current.name}</span>
      </span>
    </>
  );

  if (single) {
    return <div className="flex items-center gap-3 rounded-lg border bg-background px-2.5 py-2">{card}</div>;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg border bg-background px-2.5 py-2 transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring">
        {card}
        <ChevronsUpDownIcon className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
        <DropdownMenuLabel>Changer d’école</DropdownMenuLabel>
        {schools.map((s) => (
          <DropdownMenuItem key={s.id} asChild>
            <Link href={`/${s.slug}`} aria-current={s.id === current.id ? "true" : undefined}>
              <SchoolIcon />
              <span className="flex-1 truncate">{s.name}</span>
              {s.id === current.id && <CheckIcon className="text-primary!" />}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
