import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Mot de passe oublié"
      description="On t’envoie un lien pour choisir un nouveau mot de passe. Ça marche aussi si tu te connectais jusqu’ici par lien e-mail."
      footer={
        <Link href="/connexion" className="font-medium text-primary underline-offset-4 hover:underline">
          Retour à la connexion
        </Link>
      }
    >
      <ResetForm captchaSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />
    </AuthShell>
  );
}
