import { Suspense } from "react";
import type { Metadata } from "next";
import { HeartHandshakeIcon, LayersIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BarList } from "@/components/charts/bar-list";
import { ChartCard } from "@/components/charts/chart-card";
import { ColumnChart } from "@/components/charts/column-chart";
import { StatCard } from "@/components/home/stat-card";
import { getSchoolContext } from "@/lib/data/context";
import { familyName } from "@/lib/data/families";

export const metadata: Metadata = { title: "Statistiques" };

const pct = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 });
const dec = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export default function StatsPage({ params }: PageProps<"/[ecole]/statistiques">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Statistiques</h1>
        <p className="mt-2 text-muted-foreground">Comment le parrainage se transmet d’une promo à l’autre.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-[800px] rounded-xl" />}>
        <Stats params={params} />
      </Suspense>
    </div>
  );
}

async function Stats({ params }: { params: PageProps<"/[ecole]/statistiques">["params"] }) {
  const { ecole } = await params;
  const { network, families, index } = await getSchoolContext(ecole);
  const { students } = network;
  if (students.length === 0) {
    return <p className="text-muted-foreground">Pas encore de données à analyser.</p>;
  }

  const promos = [...new Set(students.map((s) => s.promo))].sort();
  const firstPromo = promos[0];
  const withParrain = students.filter((s) => (index.parrains.get(s.id)?.length ?? 0) > 0);
  const eligible = students.filter((s) => s.promo !== firstPromo);
  const parrainsActifs = students.filter((s) => (index.filleuls.get(s.id)?.length ?? 0) > 0);
  const maxGen = Math.max(0, ...families.generation.values()) + 1;

  // Élèves par promo
  const perPromo = promos.map((p) => ({ key: p, label: p, value: students.filter((s) => s.promo === p).length }));

  // Part d'élèves parrainés par promo (la première promo n'a personne au-dessus d'elle).
  const sponsored = promos
    .filter((p) => p !== firstPromo)
    .reverse()
    .map((p) => {
      const inPromo = students.filter((s) => s.promo === p);
      const n = inPromo.filter((s) => (index.parrains.get(s.id)?.length ?? 0) > 0).length;
      const ratio = inPromo.length ? n / inPromo.length : 0;
      return { key: p, label: `Promo ${p}`, value: ratio, display: pct.format(ratio), detail: `${n} sur ${inPromo.length} élèves` };
    });

  // Répartition du nombre de filleuls
  const buckets = ["0", "1", "2", "3", "4+"];
  const filleulDist = buckets.map((b, i) => {
    const value = students.filter((s) => {
      const n = index.filleuls.get(s.id)?.length ?? 0;
      return i === 4 ? n >= 4 : n === i;
    }).length;
    return { key: b, label: b, value, detail: `${value} élève${value > 1 ? "s" : ""} avec ${b} filleul${b === "1" || b === "0" ? "" : "s"}` };
  });

  const bigFamilies = families.families
    .filter((f) => f.members.length > 1)
    .slice(0, 8)
    .map((f) => ({
      key: f.id,
      label: familyName(f),
      value: f.members.length,
      swatch: f.color,
      detail: `${f.generations} générations, fondée en ${f.founder.promo}`,
    }));

  const topParrains = [...parrainsActifs]
    .sort((a, b) => (index.filleuls.get(b.id)?.length ?? 0) - (index.filleuls.get(a.id)?.length ?? 0) || a.lastName.localeCompare(b.lastName, "fr"))
    .slice(0, 8)
    .map((s) => ({
      key: s.id,
      label: `${s.firstName} ${s.lastName}`,
      value: index.filleuls.get(s.id)?.length ?? 0,
      swatch: families.byStudent.get(s.id)?.color,
      detail: `Promo ${s.promo}`,
    }));

  return (
    <>
      <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Élèves" value={students.length} hint={`${promos.length} promos`} icon={UsersIcon} />
        <StatCard
          label="Élèves parrainés"
          value={pct.format(eligible.length ? eligible.filter((s) => index.parrains.has(s.id)).length / eligible.length : 0)}
          hint={`hors promo ${firstPromo}, la plus ancienne`}
          icon={HeartHandshakeIcon}
        />
        <StatCard
          label="Filleuls par parrain"
          value={dec.format(parrainsActifs.length ? network.relations.length / parrainsActifs.length : 0)}
          hint={`${parrainsActifs.length} parrains actifs`}
          icon={UserPlusIcon}
        />
        <StatCard label="Plus longue lignée" value={`${maxGen} gén.`} hint={`${withParrain.length} élèves ont au moins un parrain`} icon={LayersIcon} />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Élèves par promo"
          description="Nombre d’élèves actifs dans chaque promo."
          table={{ columns: ["Promo", "Élèves"], rows: perPromo.map((d) => [d.label, d.value]) }}
        >
          <ColumnChart data={perPromo.map((d) => ({ ...d, detail: `Promo ${d.label} : ${d.value} élèves` }))} />
        </ChartCard>
        <ChartCard
          title="Combien de filleuls par élève ?"
          description="Répartition des élèves selon leur nombre de filleuls."
          table={{ columns: ["Filleuls", "Élèves"], rows: filleulDist.map((d) => [d.label, d.value]) }}
        >
          <ColumnChart data={filleulDist} />
        </ChartCard>
        <ChartCard
          title="Part d’élèves parrainés"
          description="Dans chaque promo, la part d’élèves qui ont au moins un parrain."
          table={{ columns: ["Promo", "Parrainés"], rows: sponsored.map((d) => [d.label, d.display]) }}
        >
          <BarList data={sponsored} max={1} />
        </ChartCard>
        <ChartCard
          title="Plus grandes familles"
          description="Nombre de membres, toutes générations confondues."
          table={{ columns: ["Famille", "Membres"], rows: bigFamilies.map((d) => [d.label, d.value]) }}
        >
          <BarList data={bigFamilies} unit="membres" />
        </ChartCard>
        <ChartCard
          title="Parrains les plus actifs"
          description="Élèves qui ont le plus de filleuls directs."
          table={{ columns: ["Élève", "Filleuls"], rows: topParrains.map((d) => [d.label, d.value]) }}
          className="lg:col-span-2"
        >
          <BarList data={topParrains} unit="filleuls" />
        </ChartCard>
      </div>
    </>
  );
}
