"use client";

import { useActionState, useState } from "react";
import { ArrowRightIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendMagicLink, type LoginState } from "./actions";
import { Turnstile } from "./turnstile";

export function LoginForm({ next, captchaSiteKey }: { next: string; captchaSiteKey?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState(false);
  const waitingForCaptcha = Boolean(captchaSiteKey) && !captchaToken;

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
          <MailCheckIcon className="size-5" />
        </span>
        <p className="font-medium">Vérifie ta boîte mail</p>
        <p className="text-sm text-muted-foreground">
          Un lien de connexion a été envoyé à <span className="font-medium text-foreground">{state.email}</span>.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {captchaSiteKey && <input type="hidden" name="captchaToken" value={captchaToken ?? ""} />}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom.nom@ecole.fr"
          defaultValue={state.email}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "email-error" : undefined}
          required
          className="h-11"
        />
        {state.status === "error" && (
          <p id="email-error" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
      </div>
      {captchaSiteKey && (
        <Turnstile
          siteKey={captchaSiteKey}
          resetKey={state}
          onToken={(token) => {
            setCaptchaToken(token);
            if (token) setCaptchaError(false);
          }}
          onError={() => setCaptchaError(true)}
        />
      )}
      {captchaError && (
        <p className="text-sm text-muted-foreground">
          La vérification anti-robot ne se charge pas. Désactive ton bloqueur de publicités pour ce site ou recharge la
          page.
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending || waitingForCaptcha}>
        {pending ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
        Recevoir mon lien de connexion
      </Button>
    </form>
  );
}
