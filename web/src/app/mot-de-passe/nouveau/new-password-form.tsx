"use client";

import { useActionState } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/field-error";
import { PasswordInput } from "@/components/auth/password-input";
import { updatePassword, type AuthState } from "@/lib/auth/actions";
import { MIN_PASSWORD } from "@/lib/auth/errors";

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, { status: "idle" });
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Nouveau mot de passe</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          aria-invalid={error?.field === "password" || undefined}
          aria-describedby={["password-aide", error?.field === "password" ? "form-error" : ""].filter(Boolean).join(" ")}
          required
        />
        <p id="password-aide" className="text-xs text-muted-foreground">
          Au moins {MIN_PASSWORD} caractères.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Confirme le mot de passe</Label>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          aria-invalid={error?.field === "confirm" || undefined}
          aria-describedby={error?.field === "confirm" ? "form-error" : undefined}
          required
        />
      </div>
      <FieldError id="form-error">{error?.message}</FieldError>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" /> : <CheckIcon />}
        Enregistrer le mot de passe
      </Button>
    </form>
  );
}
