import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GitForkIcon, LinkIcon, NetworkIcon, UsersIcon, LayersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FamilyList } from "@/components/home/family-list";
import { PromoChart } from "@/components/home/promo-chart";
import { RecentList } from "@/components/home/recent-list";
import { StatCard } from "@/components/home/stat-card";
import { computeFamilies } from "@/lib/data/families";
import { getNetwork, getSchool } from "@/lib/data/network";

export default function SchoolHomePage({ params }: PageProps<"/[ecole]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Suspense fallback={<p className="text-sm font-medium text-primary">Tableau de bord</p>}>
            <Eyebrow params={params} />
          </Suspense>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Le réseau en un coup d’œil</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Parrains, filleuls et familles de l’école.{" "}
            <span className="hidden lg:inline">
              Cherche quelqu’un avec <kbd className="rounded border bg-muted px-1 font-sans text-xs">⌘K</kbd> ou explore
              les lignées.
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Suspense
            fallback={
              <Button disabled>
                <NetworkIcon /> Explorer le réseau
              </Button>
            }
          >
            <ExplorerButton params={params} />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard params={params} />
      </Suspense>
    </div>
  );
}

async function ExplorerButton({ params }: { params: PageProps<"/[ecole]">["params"] }) {
  const { ecole } = await params;
  return (
    <>
    <Button variant="outline" asChild>
      <Link href={`/${ecole}/lignee`}>
        <GitForkIcon /> Arbre de lignée
      </Link>
    </Button>
    <Button asChild>
      <Link href={`/${ecole}/explorer`}>
        <NetworkIcon /> Explorer le réseau
      </Link>
    </Button>
    </>
  );
}

async function Eyebrow({ params }: { params: PageProps<"/[ecole]">["params"] }) {
  const school = await getSchool((await params).ecole);
  return <p className="text-sm font-medium text-primary">{school?.name ?? "Tableau de bord"}</p>;
}

async function Dashboard({ params }: { params: PageProps<"/[ecole]">["params"] }) {
  const school = await getSchool((await params).ecole);
  if (!school) notFound();
  const network = await getNetwork(school.id);
  const { families, byStudent, generation } = computeFamilies(network);

  if (network.students.length === 0) return <EmptyState />;

  const linked = families.filter((f) => f.members.length > 1);
  const maxGen = Math.max(0, ...generation.values()) + 1;
  const promoCounts = Object.entries(
    network.students.reduce<Record<string, number>>((acc, s) => {
      acc[s.promo] = (acc[s.promo] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .map(([promo, count]) => ({ promo, count }))
    .sort((a, b) => b.promo.localeCompare(a.promo));
  const recent = [...network.students].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <>
      <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Élèves" value={network.students.length} hint={`${promoCounts.length} promos`} icon={UsersIcon} />
        <StatCard label="Liens de parrainage" value={network.relations.length} icon={LinkIcon} />
        <StatCard
          label="Familles"
          value={linked.length}
          hint={`+ ${families.length - linked.length} élève(s) sans lien`}
          icon={NetworkIcon}
        />
        <StatCard label="Plus longue lignée" value={`${maxGen} gén.`} icon={LayersIcon} />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <FamilyList families={linked.slice(0, 6)} ecole={school.slug} />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <PromoChart counts={promoCounts} />
        </div>
      </section>

      <RecentList students={recent} ecole={school.slug} colorOf={(id) => byStudent.get(id)?.color ?? "var(--primary)"} />
    </>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-20 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
        <UsersIcon className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Le réseau est encore vide</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Ajoute les premiers élèves puis relie parrains et filleuls. L’espace d’administration arrive dans la phase 4.
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[120px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Skeleton className="h-[420px] rounded-xl lg:col-span-3" />
        <Skeleton className="h-[420px] rounded-xl lg:col-span-2" />
      </div>
    </>
  );
}
