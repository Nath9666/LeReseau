"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, SearchIcon, UsersIcon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, normalize } from "@/lib/utils";

export interface DirectoryRow {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  color: string;
  family: string | null;
  parrains: number;
  filleuls: number;
}

type SortKey = "name" | "promo" | "filleuls";
type SortDir = "asc" | "desc";

const PAGE = 50;

export function Directory({ ecole, rows, promos }: { ecole: string; rows: DirectoryRow[]; promos: string[] }) {
  const [query, setQuery] = useState("");
  const [promo, setPromo] = useState("");
  const [withoutParrain, setWithoutParrain] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "name", dir: "asc" });
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = normalize(query);
    const list = rows.filter(
      (r) =>
        (!q || normalize(`${r.firstName} ${r.lastName}`).includes(q) || normalize(`${r.lastName} ${r.firstName}`).includes(q)) &&
        (!promo || r.promo === promo) &&
        (!withoutParrain || r.parrains === 0),
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    const byName = (a: DirectoryRow, b: DirectoryRow) =>
      a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr");
    return list.sort((a, b) => {
      if (sort.key === "promo") return dir * a.promo.localeCompare(b.promo) || byName(a, b);
      if (sort.key === "filleuls") return dir * (a.filleuls - b.filleuls) || byName(a, b);
      return dir * byName(a, b);
    });
  }, [rows, query, promo, withoutParrain, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "filleuls" ? "desc" : "asc" }));

  const visible = filtered.slice(0, limit);
  const filtersActive = Boolean(query || promo || withoutParrain);

  return (
    <div className="flex flex-col gap-4">
      {/* Filtres, sur une seule ligne au-dessus du contenu */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border bg-background px-3 shadow-xs focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring sm:max-w-sm">
          <SearchIcon className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            aria-label="Rechercher par nom"
            placeholder="Rechercher par nom…"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <select
          value={promo}
          onChange={(e) => {
            setPromo(e.target.value);
            setLimit(PAGE);
          }}
          aria-label="Filtrer par promo"
          className="h-9 rounded-lg border bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <option value="">Toutes les promos</option>
          {promos.map((p) => (
            <option key={p} value={p}>
              Promo {p}
            </option>
          ))}
        </select>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm shadow-xs select-none has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring">
          <input
            type="checkbox"
            checked={withoutParrain}
            onChange={(e) => setWithoutParrain(e.target.checked)}
            className="size-4 accent-[var(--primary)]"
          />
          Sans parrain
        </label>
        <p className="text-sm text-muted-foreground sm:ml-auto" aria-live="polite">
          {filtered.length} élève{filtered.length > 1 ? "s" : ""}
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <UsersIcon className="size-5" />
          </span>
          <p className="mt-4 font-medium">Aucun élève ne correspond</p>
          {filtersActive && (
            <Button
              variant="link"
              onClick={() => {
                setQuery("");
                setPromo("");
                setWithoutParrain(false);
              }}
            >
              Effacer les filtres
            </Button>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {/* Tableau sur grand écran */}
          <table className="hidden w-full text-sm md:table">
            <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <SortHeader label="Élève" k="name" sort={sort} onSort={toggleSort} className="pl-5" />
                <SortHeader label="Promo" k="promo" sort={sort} onSort={toggleSort} />
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Famille
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  Parrains
                </th>
                <SortHeader label="Filleuls" k="filleuls" sort={sort} onSort={toggleSort} className="pr-5 text-right" align="right" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className="group border-b last:border-0 hover:bg-muted/50">
                  <td className="py-2 pr-3 pl-5">
                    <Link
                      href={`/${ecole}/eleve/${r.id}`}
                      className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                    >
                      <StudentAvatar firstName={r.firstName} lastName={r.lastName} color={r.color} size="sm" />
                      <span className="group-hover:underline">
                        {r.firstName} <span className="font-medium">{r.lastName}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{r.promo}</td>
                  <td className="px-3 py-2">
                    {r.family ? (
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: r.color }} />
                        {r.family}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Aucune</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.parrains}</td>
                  <td className="py-2 pr-5 pl-3 text-right font-medium tabular-nums">{r.filleuls}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Liste sur mobile */}
          <ul className="divide-y md:hidden">
            {visible.map((r) => (
              <li key={r.id}>
                <Link href={`/${ecole}/eleve/${r.id}`} className="flex items-center gap-3 px-4 py-3 outline-none focus-visible:bg-muted">
                  <StudentAvatar firstName={r.firstName} lastName={r.lastName} color={r.color} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">
                      {r.firstName} <span className="font-medium">{r.lastName}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {r.family ?? "Sans famille"} · {r.filleuls} filleul{r.filleuls > 1 ? "s" : ""}
                    </span>
                  </span>
                  <Badge variant="secondary">{r.promo}</Badge>
                </Link>
              </li>
            ))}
          </ul>

          {filtered.length > limit && (
            <div className="flex justify-center border-t p-3">
              <Button variant="ghost" onClick={() => setLimit((l) => l + PAGE)}>
                Afficher plus ({filtered.length - limit} restants)
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function SortHeader({
  label,
  k,
  sort,
  onSort,
  className,
  align,
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; dir: SortDir };
  onSort: (k: SortKey) => void;
  className?: string;
  align?: "right";
}) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDownIcon : sort.dir === "asc" ? ArrowUpIcon : ArrowDownIcon;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-3 py-2.5 font-medium", className)}
    >
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn(
          "inline-flex items-center gap-1 rounded outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
          active && "text-foreground",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <Icon className="size-3.5" />
      </button>
    </th>
  );
}
