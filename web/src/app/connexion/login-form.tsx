"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRightIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/field-error";
import { PasswordInput } from "@/components/auth/password-input";
import { useCaptcha } from "@/components/auth/use-captcha";
import { signInWithPassword, type AuthState } from "@/lib/auth/actions";

export function LoginForm({ next, captchaSiteKey }: { next: string; captchaSiteKey?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signInWithPassword, { status: "idle" });
  const captcha = useCaptcha(captchaSiteKey, state);
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom.nom@ecole.fr"
          defaultValue={state.email}
          aria-invalid={error?.field === "email" || undefined}
          aria-describedby={error?.field === "email" ? "form-error" : undefined}
          required
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Mot de passe</Label>
          <Link href="/mot-de-passe/oublie" className="rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring">
            Mot de passe oublié ?
          </Link>
        </div>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          aria-invalid={error?.field === "password" || undefined}
          aria-describedby={error && error.field !== "email" ? "form-error" : undefined}
          required
        />
      </div>
      <FieldError id="form-error">{error?.message}</FieldError>
      {captcha.widget}
      <Button type="submit" size="lg" disabled={pending || captcha.waiting}>
        {pending ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
        Se connecter
      </Button>
    </form>
  );
}
