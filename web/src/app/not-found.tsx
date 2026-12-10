import Link from "next/link";
import { CompassIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
        <CompassIcon className="size-6" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Page introuvable</h1>
        <p className="mt-1 max-w-sm text-muted-foreground">
          Cette école ou cette page n’existe pas, ou tu n’y as pas accès.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Revenir à mes écoles</Link>
      </Button>
    </main>
  );
}
