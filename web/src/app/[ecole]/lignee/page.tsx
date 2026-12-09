import { Suspense } from "react";
import type { Metadata } from "next";
import { GitForkIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FamilyPicker } from "@/components/lineage/family-picker";
import { LineageTree } from "@/components/lineage/lineage-tree";
import { getSchoolContext } from "@/lib/data/context";
import { familyName } from "@/lib/data/families";

export const metadata: Metadata = { title: "Arbre de lignée" };

type Props = PageProps<"/[ecole]/lignee">;

export default function LineagePage({ params, searchParams }: Props) {
  return (
    <div className="flex w-full flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <Suspense fallback={<Skeleton className="min-h-[600px] flex-1 rounded-xl" />}>
        <LineageData params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LineageData({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { ecole } = await params;
  const { famille } = await searchParams;
  const { network, families } = await getSchoolContext(ecole);
  const linked = families.families.filter((f) => f.members.length > 1);

  if (linked.length === 0) {
    return (
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <GitForkIcon className="size-5" />
        </span>
        <p className="mt-4 font-medium">Aucune famille pour l’instant</p>
        <p className="mt-1 text-sm text-muted-foreground">Les familles apparaissent dès qu’un lien de parrainage existe.</p>
      </Card>
    );
  }

  // ?famille= accepte l'id du fondateur ou de n'importe quel membre.
  const requested = typeof famille === "string" ? families.byStudent.get(famille) : undefined;
  const family = requested && requested.members.length > 1 ? requested : linked[0];
  const ids = new Set(family.members.map((m) => m.id));
  const students = family.members.map((m) => ({
    id: m.id,
    firstName: m.firstName,
    lastName: m.lastName,
    promo: m.promo,
    generation: families.generation.get(m.id) ?? 0,
  }));
  const links = network.relations
    .filter((r) => ids.has(r.parrainId) && ids.has(r.filleulId))
    .map((r) => ({ parrainId: r.parrainId, filleulId: r.filleulId }));
  const name = familyName(family);

  return (
    <>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <span className="size-3 rounded-full" style={{ background: family.color }} aria-hidden />
            {name}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {family.members.length} élèves · {family.generations} générations · fondée par {family.founder.firstName}{" "}
            {family.founder.lastName} (promo {family.founder.promo})
          </p>
        </div>
        <FamilyPicker
          ecole={ecole}
          current={family.id}
          families={linked.map((f) => ({ id: f.id, name: familyName(f), size: f.members.length }))}
        />
      </header>
      <LineageTree key={family.id} ecole={ecole} title={name} color={family.color} students={students} links={links} />
    </>
  );
}
