import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

/** Accessible une fois connecté (lien « mot de passe oublié » ou depuis le compte). */
export default function NewPasswordPage() {
  return (
    <AuthShell title="Choisis ton mot de passe" description="Tu pourras ensuite te connecter avec ton e-mail et ce mot de passe.">
      <NewPasswordForm />
    </AuthShell>
  );
}
