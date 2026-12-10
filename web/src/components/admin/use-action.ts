"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/admin/actions";

/** Lance une Server Action, affiche le résultat dans un toast et renvoie le succès. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, onSuccess?: () => void) =>
    startTransition(async () => {
      try {
        const res = await action();
        if (res.ok) {
          toast.success(res.message);
          onSuccess?.();
        } else toast.error(res.error);
      } catch {
        toast.error("La modification a échoué. Réessaie dans un instant.");
      }
    });
  return { pending, run };
}

export const selectClass =
  "h-9 rounded-lg border bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-50";
