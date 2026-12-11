import Link from "next/link";
import { KeyRoundIcon, LogOutIcon, SchoolIcon, ShieldIcon, UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getViewer } from "@/lib/data/network";
import type { School } from "@/lib/data/types";

export async function UserMenu({ school }: { school: School }) {
  const viewer = await getViewer(school.id);
  if (!viewer) return null;
  const label = viewer.isDemo ? "Mode démo" : (viewer.email ?? "Mon compte");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Mon compte" className="rounded-full">
          <span className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
            {viewer.email ? viewer.email.charAt(0).toUpperCase() : <UserIcon className="size-4" />}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="truncate text-sm font-medium text-foreground">{label}</span>
          <span className="flex items-center gap-1">
            {viewer.role === "admin" && <ShieldIcon className="size-3" />}
            {viewer.role === "admin" ? "Administrateur" : "Membre"} · {school.name}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/">
            <SchoolIcon /> Toutes mes écoles
          </Link>
        </DropdownMenuItem>
        {!viewer.isDemo && (
          <>
            <DropdownMenuItem asChild>
              <Link href="/mot-de-passe/nouveau">
                <KeyRoundIcon /> Changer de mot de passe
              </Link>
            </DropdownMenuItem>
            <form action="/auth/deconnexion" method="post">
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full">
                  <LogOutIcon /> Se déconnecter
                </button>
              </DropdownMenuItem>
            </form>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
