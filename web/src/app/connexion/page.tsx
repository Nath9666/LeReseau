import type { Metadata } from "next";
import { safeNextPath } from "@/lib/safe-path";
import { Suspense } from "react";
import { Logo } from "@/components/shell/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

async function Form({ searchParams }: { searchParams: PageProps<"/connexion">["searchParams"] }) {
  const { next, erreur } = await searchParams;
  return (
    <>
      {erreur && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erreur === "navigateur"
            ? "Ouvre le lien dans le même navigateur que celui où tu l’as demandé (pas dans l’application mail), ou demande un nouveau lien ici."
            : "Le lien a expiré ou a déjà été utilisé. Demande-en un nouveau."}
        </p>
      )}
      <LoginForm next={safeNextPath(next)} captchaSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/connexion">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <header>
          <Logo />
        </header>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Connexion ou inscription</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Pas de mot de passe : on t’envoie un lien par e-mail. Première visite ? Ce lien crée ton compte automatiquement.
            </p>
          </div>
          <Suspense>
            <Form searchParams={props.searchParams} />
          </Suspense>
        </main>
      </div>
      <div className="relative hidden overflow-hidden bg-primary lg:block" aria-hidden>
        <NetworkIllustration />
        <div className="absolute inset-x-10 bottom-10 text-primary-foreground">
          <p className="text-2xl font-semibold tracking-tight">Chaque promo laisse une trace.</p>
          <p className="mt-2 max-w-md opacity-80">
            Retrouve ton parrain, tes filleuls et toute ta lignée, génération après génération.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Petit réseau décoratif en SVG. */
function NetworkIllustration() {
  const nodes = [
    [120, 110], [260, 80], [400, 150], [200, 230], [340, 270], [480, 260], [110, 340],
    [250, 380], [420, 400], [540, 360], [170, 480], [330, 500], [480, 520],
  ];
  const links = [
    [0, 1], [1, 2], [0, 3], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7], [4, 7], [4, 8],
    [5, 9], [6, 10], [7, 11], [8, 11], [8, 12], [9, 12],
  ];
  return (
    <svg viewBox="0 0 640 640" className="absolute inset-0 size-full text-primary-foreground">
      {links.map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
      ))}
      {nodes.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 14 : 9} fill="currentColor" fillOpacity={i % 3 === 0 ? 0.9 : 0.45} />
      ))}
    </svg>
  );
}
