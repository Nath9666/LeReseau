"use client";

import { useActionState } from "react";
import { ArrowRightIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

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
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
        Recevoir mon lien de connexion
      </Button>
    </form>
  );
}
