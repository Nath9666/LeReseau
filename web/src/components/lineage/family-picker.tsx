"use client";

import { useRouter } from "next/navigation";

export interface FamilyOption {
  id: string;
  name: string;
  size: number;
}

/** Choix de la famille affichée ; l'URL garde la sélection (?famille=). */
export function FamilyPicker({ ecole, families, current }: { ecole: string; families: FamilyOption[]; current: string }) {
  const router = useRouter();
  return (
    <select
      value={current}
      onChange={(e) => router.push(`/${ecole}/lignee?famille=${e.target.value}`)}
      aria-label="Choisir une famille"
      className="h-9 min-w-56 rounded-lg border bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {families.map((f) => (
        <option key={f.id} value={f.id}>
          {f.name} ({f.size})
        </option>
      ))}
    </select>
  );
}
