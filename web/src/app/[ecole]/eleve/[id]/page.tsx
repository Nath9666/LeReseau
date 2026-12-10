import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRightIcon, GitForkIcon, LayersIcon, NetworkIcon, UsersIcon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyLinkButton } from "@/components/student/copy-link-button";
import { AncestorChain, DescendantTree } from "@/components/student/lineage";
import { StudentRow } from "@/components/student/student-row";
import { getSchoolContext } from "@/lib/data/context";
import { familyName } from "@/lib/data/families";
import { ancestorLevels, coFilleuls, countTree, descendantTree } from "@/lib/data/lineage";
import type { Student } from "@/lib/data/types";

type Props = PageProps<"/[ecole]/eleve/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ecole, id } = await params;
  const { index } = await getSchoolContext(ecole);
  const s = index.byId.get(id);
  return { title: s ? `${s.firstName} ${s.lastName}` : "Élève introuvable" };
}

export default function StudentPage({ params }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile params={params} />
      </Suspense>
    </div>
  );
}

async function Profile({ params }: { params: Props["params"] }) {
  const { ecole, id } = await params;
  const { school, families, index } = await getSchoolContext(ecole);
  const student = index.byId.get(id);
  if (!student) notFound();

  const family = families.byStudent.get(id);
  const color = family?.color ?? "var(--primary)";
  const colorOf = (sid: string) => families.byStudent.get(sid)?.color ?? "var(--primary)";
  const parrains = index.parrains.get(id) ?? [];
  const filleuls = index.filleuls.get(id) ?? [];
  const ancestors = ancestorLevels(index, id);
  const descendants = descendantTree(index, id);
  const siblings = coFilleuls(index, id);
  const generation = (families.generation.get(id) ?? 0) + 1;

  return (
    <>
      <nav aria-label="Fil d’Ariane" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href={`/${ecole}`} className="hover:text-foreground">
          {school.name}
        </Link>
        <ChevronRightIcon className="size-4" />
        <span className="text-foreground">
          {student.firstName} {student.lastName}
        </span>
      </nav>

      <Card className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-x-0 top-0 h-24 opacity-20" style={{ background: color }} />
        <div className="relative flex flex-col gap-5 p-6 pt-12 sm:flex-row sm:items-end">
          <StudentAvatar firstName={student.firstName} lastName={student.lastName} color={color} size="xl" className="ring-4" />
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-semibold tracking-tight">
              {student.firstName} {student.lastName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge>Promo {student.promo}</Badge>
              {family && family.members.length > 1 && (
                <Badge variant="outline" className="gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: color }} />
                  {familyName(family)} · génération {generation}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyLinkButton />
            {family && family.members.length > 1 && (
              <Button variant="outline" asChild>
                <Link href={`/${ecole}/lignee?famille=${student.id}`}>
                  <GitForkIcon /> Arbre
                </Link>
              </Button>
            )}
            <Button asChild>
              <Link href={`/${ecole}/explorer?focus=${student.id}`}>
                <NetworkIcon /> Voir dans le graphe
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      <section aria-label="Chiffres" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Parrains" value={parrains.length} icon={UsersIcon} />
        <Stat label="Filleuls" value={filleuls.length} icon={UsersIcon} />
        <Stat label="Descendants" value={countTree(descendants)} icon={GitForkIcon} />
        <Stat label="Taille de la famille" value={family?.members.length ?? 1} icon={LayersIcon} />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PeopleCard
          title="Parrains"
          empty="Pas de parrain enregistré."
          people={parrains}
          ecole={ecole}
          colorOf={colorOf}
        />
        <PeopleCard
          title="Filleuls"
          empty="Pas encore de filleul."
          people={filleuls}
          ecole={ecole}
          colorOf={colorOf}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>Lignée</CardTitle>
            <CardDescription>Des ancêtres jusqu’aux derniers descendants.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {ancestors.length === 0 && descendants.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun lien de parrainage pour le moment.</p>
            ) : (
              <>
                <AncestorChain levels={ancestors} student={student} ecole={ecole} color={color} />
                {descendants.length > 0 && (
                  <div className="-mt-4 ml-3">
                    <DescendantTree nodes={descendants} ecole={ecole} color={color} />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
        <PeopleCard
          title="Co-filleuls"
          description="Les autres filleuls des mêmes parrains."
          empty="Aucun co-filleul."
          people={siblings}
          ecole={ecole}
          colorOf={colorOf}
        />
      </div>
    </>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof UsersIcon }) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <span className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="size-4" />
      </span>
      <div>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
}

function PeopleCard({
  title,
  description,
  empty,
  people,
  ecole,
  colorOf,
}: {
  title: string;
  description?: string;
  empty: string;
  people: Student[];
  ecole: string;
  colorOf: (id: string) => string;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {title}
          <span className="text-sm font-normal text-muted-foreground tabular-nums">{people.length}</span>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {people.length === 0 ? (
          <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {people.map((p) => (
              <li key={p.id}>
                <StudentRow student={p} ecole={ecole} color={colorOf(p.id)} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ProfileSkeleton() {
  return (
    <>
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-44 rounded-xl" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[74px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </>
  );
}
