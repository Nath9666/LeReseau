import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getSignupSchools } from "@/lib/auth/schools";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Inscription" };

async function Form() {
  const schools = await getSignupSchools();
  return <SignupForm schools={schools} captchaSiteKey={process.env.TURNSTILE_SITE_KEY || undefined} />;
}

export default function SignupPage() {
  return (
    <AuthShell
      title="Créer un compte"
      description="Choisis ton école, puis inscris-toi avec Google ou avec ton e-mail."
      footer={
        <>
          Déjà un compte ?{" "}
          <Link href="/connexion" className="font-medium text-primary underline-offset-4 hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="flex flex-col gap-4">
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-52 rounded-lg" />
          </div>
        }
      >
        <Form />
      </Suspense>
    </AuthShell>
  );
}
