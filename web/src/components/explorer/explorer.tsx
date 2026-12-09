"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightIcon,
  FocusIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, normalize } from "@/lib/utils";
import { NetworkCanvas, type NetworkCanvasHandle } from "./network-canvas";
import type { GraphLink, GraphStudent, LegendFamily } from "./types";
import { useGraphIndex } from "./use-graph-index";

/** Largeur du panneau latéral sur grand écran (w-96 + marge). */
function panelOffset() {
  return window.matchMedia("(min-width: 768px)").matches ? 400 : 0;
}

interface Props {
  ecole: string;
  students: GraphStudent[];
  links: GraphLink[];
  promos: string[];
  families: LegendFamily[];
}

export function Explorer({ ecole, students, links, promos, families }: Props) {
  const searchParams = useSearchParams();
  const canvasRef = useRef<NetworkCanvasHandle>(null);
  const index = useGraphIndex(students, links);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [promoFilter, setPromoFilter] = useState<Set<string>>(new Set());
  const [lineageOnly, setLineageOnly] = useState(false);

  const select = useCallback(
    (id: string | null, center = false) => {
      setSelectedId(id);
      if (!id) setLineageOnly(false);
      if (id && center) canvasRef.current?.centerOn(id, 1.8, panelOffset());
      // URL partageable sans recharger la page.
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("focus", id);
      else url.searchParams.delete("focus");
      window.history.replaceState(null, "", url);
    },
    [],
  );

  // Sélection initiale depuis ?focus=…, sinon vue d'ensemble.
  const initialFocus = searchParams.get("focus");
  const onReady = useCallback(() => {
    requestAnimationFrame(() => {
      if (initialFocus && index.byId.has(initialFocus)) {
        setSelectedId(initialFocus);
        canvasRef.current?.centerOn(initialFocus, 2, panelOffset());
      } else {
        canvasRef.current?.fit();
      }
    });
  }, [initialFocus, index]);

  const highlighted = useMemo(() => {
    let set: Set<string> | null = null;
    if (selectedId && lineageOnly) set = index.lineage(selectedId);
    else if (hoverId) set = index.neighbors(hoverId);
    else if (selectedId) set = index.neighbors(selectedId);
    if (promoFilter.size) {
      const byPromo = new Set(students.filter((s) => promoFilter.has(s.promo)).map((s) => s.id));
      set = set ? new Set([...set].filter((id) => byPromo.has(id))) : byPromo;
      if (selectedId) set.add(selectedId);
    }
    return set;
  }, [selectedId, hoverId, lineageOnly, promoFilter, index, students]);

  // Échap pour désélectionner.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement)) select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [select]);

  const selected = selectedId ? index.byId.get(selectedId) : undefined;

  return (
    <div className="relative min-h-[520px] flex-1 overflow-hidden">
      <NetworkCanvas
        ref={canvasRef}
        students={students}
        links={links}
        highlighted={highlighted}
        selectedId={selectedId}
        hoverId={hoverId}
        onHover={setHoverId}
        onSelect={(id) => select(id)}
        onReady={onReady}
      />

      {/* Barre d'outils */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col gap-2 sm:inset-x-4 sm:top-4">
        <div className="pointer-events-auto flex w-full max-w-sm flex-col gap-2">
          <GraphSearch students={students} onPick={(id) => select(id, true)} />
        </div>
        <div
          role="group"
          aria-label="Filtrer par promo"
          className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto pb-1"
        >
          {promos.map((p) => {
            const active = promoFilter.has(p);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setPromoFilter((prev) => {
                    const next = new Set(prev);
                    if (next.has(p)) next.delete(p);
                    else next.add(p);
                    return next;
                  })
                }
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium shadow-xs backdrop-blur transition outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background/80 text-muted-foreground hover:text-foreground",
                )}
              >
                {p}
              </button>
            );
          })}
          {promoFilter.size > 0 && (
            <button
              type="button"
              onClick={() => setPromoFilter(new Set())}
              className="shrink-0 rounded-full px-2 py-1 text-xs text-muted-foreground underline-offset-2 hover:underline"
            >
              Tout afficher
            </button>
          )}
        </div>
      </div>

      {/* Légende */}
      <div className="pointer-events-none absolute bottom-4 left-4 hidden rounded-xl border bg-background/85 p-3 shadow-sm backdrop-blur md:block">
        <p className="mb-2 text-xs font-medium text-muted-foreground">Plus grandes familles</p>
        <ul className="flex flex-col gap-1.5">
          {families.map((f) => (
            <li key={f.id} className="flex items-center gap-2 text-xs">
              <span className="size-2.5 rounded-full" style={{ background: f.color }} />
              <span className="flex-1">{f.name}</span>
              <span className="text-muted-foreground tabular-nums">{f.size}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t pt-2 text-[11px] text-muted-foreground">Taille du point = nombre de filleuls</p>
      </div>

      {/* Contrôles de zoom */}
      <div
        className={cn(
          "absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-xl border bg-background/90 shadow-sm backdrop-blur transition-[right]",
          selected && "md:right-[25rem]",
        )}
      >
        <ZoomButton label="Zoomer" onClick={() => canvasRef.current?.zoomBy(1.4)}>
          <PlusIcon />
        </ZoomButton>
        <ZoomButton label="Dézoomer" onClick={() => canvasRef.current?.zoomBy(1 / 1.4)}>
          <MinusIcon />
        </ZoomButton>
        <ZoomButton label="Tout voir" onClick={() => canvasRef.current?.fit()}>
          <MaximizeIcon />
        </ZoomButton>
      </div>

      {/* Panneau de l'élève sélectionné */}
      {selected && (
        <aside
          aria-label={`${selected.firstName} ${selected.lastName}`}
          className="absolute inset-x-3 bottom-3 max-h-[55%] overflow-y-auto rounded-2xl border bg-popover shadow-xl animate-in fade-in-0 slide-in-from-bottom-4 md:inset-x-auto md:top-4 md:right-4 md:bottom-4 md:max-h-none md:w-96 md:slide-in-from-right-4 md:slide-in-from-bottom-0"
        >
          <div className="sticky top-0 flex items-start gap-3 border-b bg-popover/95 p-4 backdrop-blur">
            <StudentAvatar firstName={selected.firstName} lastName={selected.lastName} color={selected.color} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold">
                {selected.firstName} {selected.lastName}
              </p>
              <Badge variant="secondary" className="mt-1">
                Promo {selected.promo}
              </Badge>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="Fermer" onClick={() => select(null)}>
              <XIcon />
            </Button>
          </div>
          <div className="flex flex-col gap-5 p-4">
            <div className="flex gap-2">
              <Button asChild className="flex-1">
                <Link href={`/${ecole}/eleve/${selected.id}`}>
                  Voir le profil <ArrowRightIcon />
                </Link>
              </Button>
              <Button
                variant={lineageOnly ? "default" : "outline"}
                aria-pressed={lineageOnly}
                onClick={() => setLineageOnly((v) => !v)}
              >
                <FocusIcon /> Lignée
              </Button>
            </div>
            <PeopleList
              title="Parrains"
              ids={index.parrains.get(selected.id) ?? []}
              index={index}
              empty="Pas de parrain"
              onPick={(id) => select(id, true)}
              onHover={setHoverId}
            />
            <PeopleList
              title="Filleuls"
              ids={index.filleuls.get(selected.id) ?? []}
              index={index}
              empty="Pas de filleul"
              onPick={(id) => select(id, true)}
              onHover={setHoverId}
            />
          </div>
        </aside>
      )}

      <p className="sr-only" aria-live="polite">
        {selected ? `${selected.firstName} ${selected.lastName} sélectionné, promo ${selected.promo}.` : ""}
      </p>
    </div>
  );
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-none" aria-label={label} onClick={onClick}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  );
}

function PeopleList({
  title,
  ids,
  index,
  empty,
  onPick,
  onHover,
}: {
  title: string;
  ids: string[];
  index: ReturnType<typeof useGraphIndex>;
  empty: string;
  onPick: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {title} <span className="tabular-nums">{ids.length}</span>
      </h3>
      {ids.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {ids.map((id) => {
            const s = index.byId.get(id)!;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onPick(id)}
                  onMouseEnter={() => onHover(id)}
                  onMouseLeave={() => onHover(null)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <StudentAvatar firstName={s.firstName} lastName={s.lastName} color={s.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate">
                    {s.firstName} <span className="font-medium">{s.lastName}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{s.promo}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Champ de recherche intégré au graphe : sélectionne et centre l'élève choisi. */
function GraphSearch({ students, onPick }: { students: GraphStudent[]; onPick: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const q = normalize(query);
  const results = useMemo(
    () =>
      q
        ? students
            .filter((s) => normalize(`${s.firstName} ${s.lastName}`).includes(q) || normalize(`${s.lastName} ${s.firstName}`).includes(q))
            .slice(0, 6)
        : [],
    [q, students],
  );
  const pick = (id: string) => {
    onPick(id);
    setQuery("");
  };

  return (
    <div className="relative">
      <div className="flex h-10 items-center gap-2 rounded-xl border bg-background/90 px-3 shadow-sm backdrop-blur focus-within:ring-[3px] focus-within:ring-ring">
        <SearchIcon className="size-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              pick(results[active].id);
            } else if (e.key === "Escape") {
              setQuery("");
            }
          }}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="graph-search-results"
          aria-activedescendant={results[active] ? `gs-${results[active].id}` : undefined}
          aria-label="Trouver un élève dans le graphe"
          placeholder="Trouver dans le graphe…"
          className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {results.length > 0 && (
        <ul
          id="graph-search-results"
          role="listbox"
          className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-xl border bg-popover p-1 shadow-lg"
        >
          {results.map((s, i) => (
            <li
              key={s.id}
              id={`gs-${s.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s.id);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm", i === active && "bg-muted")}
            >
              <StudentAvatar firstName={s.firstName} lastName={s.lastName} color={s.color} size="sm" />
              <span className="flex-1 truncate">
                {s.firstName} <span className="font-medium">{s.lastName}</span>
              </span>
              <span className="text-xs text-muted-foreground">{s.promo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
