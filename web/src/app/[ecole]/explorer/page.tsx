import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { Explorer } from "@/components/explorer/explorer";
import { getSchoolContext } from "@/lib/data/context";
import { familyName } from "@/lib/data/families";

export const metadata: Metadata = { title: "Explorer le réseau" };

export default function ExplorerPage({ params }: PageProps<"/[ecole]/explorer">) {
  return (
    <>
      <h1 className="sr-only">Explorer le réseau</h1>
      <Suspense fallback={<ExplorerSkeleton />}>
        <ExplorerData params={params} />
      </Suspense>
    </>
  );
}

async function ExplorerData({ params }: { params: PageProps<"/[ecole]/explorer">["params"] }) {
  const { ecole } = await params;
  const { network, families } = await getSchoolContext(ecole);
  const students = network.students.map((s) => {
    const f = families.byStudent.get(s.id)!;
    return {
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      promo: s.promo,
      color: f.color,
      familyId: f.id,
    };
  });
  const links = network.relations.map((r) => ({ source: r.parrainId, target: r.filleulId }));
  const promos = [...new Set(network.students.map((s) => s.promo))].sort().reverse();
  const legend = families.families
    .filter((f) => f.members.length > 1)
    .slice(0, 5)
    .map((f) => ({ id: f.id, name: familyName(f), color: f.color, size: f.members.length }));

  return <Explorer ecole={ecole} students={students} links={links} promos={promos} families={legend} />;
}

function ExplorerSkeleton() {
  return (
    <div className="relative flex min-h-[520px] flex-1 items-center justify-center bg-graph-bg">
      <Skeleton className="absolute top-4 left-4 h-10 w-80 rounded-xl" />
      <p className="text-sm text-muted-foreground">Chargement du réseau…</p>
    </div>
  );
}
