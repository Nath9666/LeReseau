import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { Directory } from "@/components/directory/directory";
import { getSchoolContext } from "@/lib/data/context";
import { familyName } from "@/lib/data/families";

export const metadata: Metadata = { title: "Annuaire" };

export default function DirectoryPage({ params }: PageProps<"/[ecole]/annuaire">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Annuaire</h1>
        <p className="mt-2 text-muted-foreground">Tous les élèves du réseau, à filtrer et trier.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-[600px] rounded-xl" />}>
        <DirectoryData params={params} />
      </Suspense>
    </div>
  );
}

async function DirectoryData({ params }: { params: PageProps<"/[ecole]/annuaire">["params"] }) {
  const { ecole } = await params;
  const { network, families, index } = await getSchoolContext(ecole);
  const rows = network.students.map((s) => {
    const f = families.byStudent.get(s.id)!;
    return {
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      promo: s.promo,
      color: f.color,
      family: f.members.length > 1 ? familyName(f) : null,
      parrains: index.parrains.get(s.id)?.length ?? 0,
      filleuls: index.filleuls.get(s.id)?.length ?? 0,
    };
  });
  const promos = [...new Set(network.students.map((s) => s.promo))].sort().reverse();
  return <Directory ecole={ecole} rows={rows} promos={promos} />;
}
