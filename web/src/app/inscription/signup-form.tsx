"use client";

import { useActionState, useState } from "react";
import { Loader2Icon, MailCheckIcon, UserPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrDivider } from "@/components/auth/auth-shell";
import { FieldError } from "@/components/auth/field-error";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { SchoolSelect } from "@/components/auth/school-select";
import { useCaptcha } from "@/components/auth/use-captcha";
import { signUp, type AuthState } from "@/lib/auth/actions";
import { MIN_PASSWORD } from "@/lib/auth/errors";
import type { School } from "@/lib/data/types";

export function SignupForm({ schools, captchaSiteKey }: { schools: School[]; captchaSiteKey?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, { status: "idle" });
  const [ecole, setEcole] = useState(schools.length === 1 ? schools[0].slug : "");
  const captcha = useCaptcha(captchaSiteKey, state);
  const error = state.status === "error" ? state : null;
  const describe = (f: AuthState["field"]) => (error?.field === f ? "form-error" : undefined);

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
          <MailCheckIcon className="size-5" />
        </span>
        <p className="font-medium">Vérifie ta boîte mail</p>
        <p className="text-sm text-muted-foreground">
          Clique sur le lien envoyé à <span className="font-medium text-foreground">{state.email}</span> pour activer ton
          compte. Pense à regarder dans les spams.
        </p>
      </div>
    );
  }

  if (schools.length === 0) {
    return (
      <p role="status" className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Aucune école n’est encore ouverte aux inscriptions. Demande à un administrateur de t’inviter.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="ecole">Ton école</Label>
        <SchoolSelect
          schools={schools}
          value={ecole}
          onChange={setEcole}
          invalid={error?.field === "ecole"}
          describedBy={["ecole-aide", describe("ecole")].filter(Boolean).join(" ")}
        />
        <p id="ecole-aide" className="text-xs text-muted-foreground">
          Tu accèdes au réseau de cette école dès la création du compte.
        </p>
      </div>

      <GoogleButton
        href={`/auth/google?ecole=${encodeURIComponent(ecole)}`}
        disabled={!ecole}
        describedBy={!ecole ? "ecole-aide" : undefined}
      />
      <OrDivider />

      <form action={action} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="ecole" value={ecole} />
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
            aria-describedby={describe("email")}
            required
            className="h-11"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Mot de passe</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            aria-invalid={error?.field === "password" || undefined}
            aria-describedby={["password-aide", describe("password")].filter(Boolean).join(" ")}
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
            aria-describedby={describe("confirm")}
            required
          />
        </div>
        <FieldError id="form-error">{error?.message}</FieldError>
        {captcha.widget}
        <Button type="submit" size="lg" disabled={pending || captcha.waiting}>
          {pending ? <Loader2Icon className="animate-spin" /> : <UserPlusIcon />}
          Créer mon compte
        </Button>
      </form>
    </div>
  );
}
