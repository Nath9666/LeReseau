"use client";

import { useMemo, useState } from "react";
import { ChevronsUpDownIcon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { normalize } from "@/lib/utils";
import type { AdminStudent } from "./types";

/** Sélecteur d'élève avec recherche insensible aux accents. */
export function StudentPicker({
  id,
  students,
  value,
  onChange,
  placeholder,
  exclude,
}: {
  id?: string;
  students: AdminStudent[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder: string;
  exclude?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = students.find((s) => s.id === value);
  const results = useMemo(() => {
    const q = normalize(query);
    return students
      .filter((s) => s.id !== exclude)
      .filter((s) => !q || normalize(`${s.firstName} ${s.lastName} ${s.promo}`).includes(q))
      .slice(0, 50);
  }, [students, query, exclude]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          {selected ? (
            <span className="flex min-w-0 items-center gap-2">
              <StudentAvatar size="sm" firstName={selected.firstName} lastName={selected.lastName} color={selected.color} />
              <span className="truncate">
                {selected.firstName} {selected.lastName}
              </span>
              <span className="text-xs text-muted-foreground">{selected.promo}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0">
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Nom, prénom ou promo…" />
          <CommandList>
            <CommandEmpty>Aucun élève trouvé.</CommandEmpty>
            {results.map((s) => (
              <CommandItem
                key={s.id}
                value={s.id}
                onSelect={() => {
                  onChange(s.id);
                  setOpen(false);
                  setQuery("");
                }}
              >
                <StudentAvatar size="sm" firstName={s.firstName} lastName={s.lastName} color={s.color} />
                <span className="truncate">
                  {s.firstName} {s.lastName}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">{s.promo}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
