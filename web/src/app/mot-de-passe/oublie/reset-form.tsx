"use client";

import { useActionState } from "react";
import { Loader2Icon, MailCheckIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/field-error";
import { useCaptcha } from "@/components/auth/use-captcha";
import { requestPasswordReset, type AuthState } from "@/lib/auth/actions";

export function ResetForm({ captchaSiteKey }: { captchaSiteKey?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, { status: "idle" });
  const captcha = useCaptcha(captchaSiteKey, state);
  const error = state.status === "error" ? state : null;

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
          <MailCheckIcon className="size-5" />
        </span>
        <p className="font-medium">Vérifie ta boîte mail</p>
        <p className="text-sm text-muted-foreground">
          Si un compte existe pour <span className="font-medium text-foreground">{state.email}</span>, tu vas recevoir un
          lien pour choisir un nouveau mot de passe.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom.nom@ecole.fr"
          defaultValue={state.email}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? "form-error" : undefined}
          required
          className="h-11"
        />
      </div>
      <FieldError id="form-error">{error?.message}</FieldError>
      {captcha.widget}
      <Button type="submit" size="lg" disabled={pending || captcha.waiting}>
        {pending ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
        Recevoir le lien
      </Button>
    </form>
  );
}
