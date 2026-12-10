import { FlaskConicalIcon } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";

/** Rappelle que les données affichées sont fictives. */
export function DemoBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <aside aria-label="Mode démo" className="flex items-center justify-center gap-2 border-b bg-warning/15 px-4 py-1.5 text-center text-xs text-foreground">
      <FlaskConicalIcon className="size-3.5 shrink-0" />
      Mode démo : données fictives. Configure Supabase dans <code className="font-mono">.env.local</code> pour voir le vrai réseau.
    </aside>
  );
}
