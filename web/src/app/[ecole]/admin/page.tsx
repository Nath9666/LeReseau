import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldOffIcon } from "lucide-react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminData } from "@/lib/admin/data";
import { getSchoolContext } from "@/lib/data/context";
import { getViewer } from "@/lib/data/network";

export const metadata: Metadata = { title: "Administration" };

export default function AdminPage({ params }: PageProps<"/[ecole]/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
        <p className="mt-2 text-muted-foreground">Gère les élèves, les liens de parrainage et les accès à l’école.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-[560px] rounded-xl" />}>
        <AdminData params={params} />
      </Suspense>
    </div>
  );
}

async function AdminData({ params }: { params: PageProps<"/[ecole]/admin">["params"] }) {
  const { ecole } = await params;
  const { school, network, families, index } = await getSchoolContext(ecole);
  const viewer = await getViewer(school.id);

  if (viewer?.role !== "admin") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <ShieldOffIcon className="size-8 text-muted-foreground" />
        <h2 className="text-lg font-medium">Réservé aux administrateurs</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Demande à un administrateur de {school.name} de te donner ce rôle si tu dois modifier le réseau.
        </p>
        <Link href={`/${ecole}`} className={buttonVariants({ variant: "outline" })}>
          Retour à l’accueil
        </Link>
      </div>
    );
  }

  const data = await getAdminData(school.id);
  const students = network.students.map((s) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    promo: s.promo,
    color: families.byStudent.get(s.id)?.color ?? "var(--primary)",
    parrains: index.parrains.get(s.id)?.length ?? 0,
    filleuls: index.filleuls.get(s.id)?.length ?? 0,
  }));
  const relations = network.relations.map(({ id, parrainId, filleulId }) => ({ id, parrainId, filleulId }));
  return <AdminTabs ecole={ecole} students={students} relations={relations} data={data} />;
}
