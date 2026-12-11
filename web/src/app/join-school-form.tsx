"use client";

import { useActionState, useState } from "react";
import { ArrowRightIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/field-error";
import { SchoolSelect } from "@/components/auth/school-select";
import { joinSchool, type AuthState } from "@/lib/auth/actions";
import type { School } from "@/lib/data/types";

/** Compte sans école (ex. connexion Google sans passer par l'inscription). */
export function JoinSchoolForm({ schools }: { schools: School[] }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(joinSchool, { status: "idle" });
  const [ecole, setEcole] = useState("");
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="mt-6 flex w-full max-w-sm flex-col gap-3 text-left">
      <Label htmlFor="ecole">Ton école</Label>
      <SchoolSelect schools={schools} value={ecole} onChange={setEcole} invalid={Boolean(error)} describedBy={error ? "join-error" : undefined} />
      <FieldError id="join-error">{error?.message}</FieldError>
      <Button type="submit" disabled={pending || !ecole}>
        {pending ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
        Rejoindre cette école
      </Button>
    </form>
  );
}
