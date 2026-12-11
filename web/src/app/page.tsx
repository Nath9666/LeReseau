import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRightIcon, LogOutIcon, SchoolIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoBanner } from "@/components/shell/demo-banner";
import { SimpleHeader } from "@/components/shell/simple-header";
import { isSupabaseConfigured } from "@/lib/env";
import { getSchools } from "@/lib/data/network";
import { getSignupSchools } from "@/lib/auth/schools";
import { JoinSchoolForm } from "./join-school-form";

/**
 * Point d'entrée : redirige vers l'école de l'utilisateur,
 * ou le laisse choisir s'il en a plusieurs.
 */
export default function SchoolPickerPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <SimpleHeader>
        {isSupabaseConfigured && (
          <form action="/auth/deconnexion" method="post">
            <Button variant="ghost" size="sm" type="submit">
              <LogOutIcon /> Se déconnecter
            </Button>
          </form>
        )}
      </SimpleHeader>
      <main id="contenu" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12 sm:px-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Choisis ton école</h1>
          <p className="mt-2 text-muted-foreground">Chaque école a son propre réseau de parrains et de filleuls.</p>
        </div>
        <Suspense
          fallback={
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
          }
        >
          <SchoolList />
        </Suspense>
      </main>
    </div>
  );
}

async function SchoolList() {
  const schools = await getSchools();

  if (schools.length === 1) redirect(`/${schools[0].slug}`);

  if (schools.length === 0) {
    const available = await getSignupSchools();
    return (
      <Card className="flex flex-col items-center px-6 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <SchoolIcon className="size-5" />
        </span>
        <h2 className="mt-4 font-semibold">Aucune école pour le moment</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {available.length > 0
            ? "Ton compte n’est rattaché à aucune école. Choisis la tienne pour accéder à son réseau."
            : "Ton compte n’est rattaché à aucune école. Demande à un administrateur de ton école de t’ajouter."}
        </p>
        {available.length > 0 && <JoinSchoolForm schools={available} />}
      </Card>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {schools.map((s) => (
        <li key={s.id}>
          <Link
            href={`/${s.slug}`}
            className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition outline-none hover:border-primary/40 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
              <SchoolIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{s.name}</span>
              <span className="block text-xs text-muted-foreground">/{s.slug}</span>
            </span>
            <ArrowRightIcon className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
