import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthAlert, AuthShell, OrDivider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { safeNextPath } from "@/lib/safe-path";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

const ERRORS: Record<string, string> = {
  navigateur:
    "Ouvre le lien dans le même navigateur que celui où tu l’as demandé (pas dans l’application mail), ou recommence ici.",
  google: "La connexion avec Google n’a pas abouti. Réessaie, ou utilise ton e-mail et ton mot de passe.",
  demo: "Mode démo : la connexion est désactivée tant que Supabase n’est pas configuré.",
  lien: "Le lien a expiré ou a déjà été utilisé. Recommence pour en recevoir un nouveau.",
};

async function Content({ searchParams }: { searchParams: PageProps<"/connexion">["searchParams"] }) {
  const { next, erreur } = await searchParams;
  const safeNext = safeNextPath(next);
  const message = typeof erreur === "string" ? (ERRORS[erreur] ?? ERRORS.lien) : null;
  return (
    <>
      {message && <AuthAlert>{message}</AuthAlert>}
      <GoogleButton href={`/auth/google?next=${encodeURIComponent(safeNext)}`} />
      <OrDivider />
      <LoginForm next={safeNext} captchaSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/connexion">) {
  return (
    <AuthShell
      title="Connexion"
      description="Content de te revoir. Connecte-toi pour retrouver le réseau de ton école."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="font-medium text-primary underline-offset-4 hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <Suspense>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </AuthShell>
  );
}
