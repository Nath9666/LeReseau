import type { Metadata } from "next";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { familyColor } from "@/lib/data/families";
import { ToastDemo } from "./toast-demo";

export const metadata: Metadata = { title: "Design system" };

const COLORS = [
  ["background", "Fond"],
  ["card", "Carte"],
  ["muted", "Atténué"],
  ["accent", "Accent"],
  ["primary", "Primaire"],
  ["success", "Succès"],
  ["warning", "Attention"],
  ["destructive", "Danger"],
] as const;

const PEOPLE = [
  ["Camille", "MARTIN", "demo-001"],
  ["Lucas", "DUBOIS", "demo-002"],
  ["Inès", "MOREL", "demo-003"],
  ["Hugo", "PETIT", "demo-004"],
  ["Jade", "ROUX", "demo-005"],
  ["Tom", "SIMON", "demo-006"],
] as const;

export default function DesignPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <p className="text-sm font-medium text-primary">Référence</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Design system</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Les briques communes de l’interface. Toutes les couleurs viennent des jetons de{" "}
          <code className="font-mono text-sm">globals.css</code> et s’adaptent au thème clair ou sombre.
        </p>
      </header>

      <Section title="Couleurs" description="Jetons sémantiques : on nomme l’usage, pas la teinte.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLORS.map(([token, label]) => (
            <div key={token} className="overflow-hidden rounded-xl border">
              <div className="h-16" style={{ background: `var(--${token})` }} />
              <div className="px-3 py-2">
                <p className="text-sm font-medium">{label}</p>
                <p className="font-mono text-xs text-muted-foreground">--{token}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Couleurs de famille"
        description="Calculées à partir du fondateur de la famille : elles ne changent plus à chaque rechargement."
      >
        <div className="flex flex-wrap gap-4">
          {PEOPLE.map(([first, last, id]) => (
            <div key={id} className="flex items-center gap-2">
              <StudentAvatar firstName={first} lastName={last} color={familyColor(id)} />
              <span className="text-sm">
                {first} {last}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typographie" description="Geist, avec une échelle resserrée.">
        <div className="flex flex-col gap-2">
          <p className="text-4xl font-semibold tracking-tight">Titre de page</p>
          <p className="text-2xl font-semibold tracking-tight">Titre de section</p>
          <p className="text-base">Texte courant, pour lire confortablement une fiche élève.</p>
          <p className="text-sm text-muted-foreground">Texte secondaire et légendes.</p>
        </div>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap items-center gap-2">
          <Button><PlusIcon /> Ajouter un élève</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="outline">Contour</Button>
          <Button variant="ghost">Discret</Button>
          <Button variant="destructive"><Trash2Icon /> Supprimer</Button>
          <Button variant="link">Lien</Button>
          <Button disabled>Désactivé</Button>
        </div>
      </Section>

      <Section title="Champs et badges">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="ds-name">Nom de l’élève</Label>
            <Input id="ds-name" placeholder="Ex. Camille Martin" />
            <p className="text-xs text-muted-foreground">
              Raccourci de recherche : <Kbd>⌘</Kbd> <Kbd>K</Kbd>
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Badge>Promo 2026</Badge>
            <Badge variant="secondary">Parrain</Badge>
            <Badge variant="success">Actif</Badge>
            <Badge variant="outline">Archivé</Badge>
          </div>
        </div>
      </Section>

      <Section title="Notifications" description="Remplacent les alert() de l’ancienne version.">
        <ToastDemo />
      </Section>

      <Section title="Chargement" description="Des squelettes à la forme du contenu, plutôt qu’un écran bloquant.">
        <Card className="flex items-center gap-4 p-5">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Card>
      </Section>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
