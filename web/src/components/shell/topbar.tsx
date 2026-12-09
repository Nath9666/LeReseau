import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { computeFamilies } from "@/lib/data/families";
import { getNetwork } from "@/lib/data/network";
import { CommandMenu } from "./command-menu";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

async function SearchWithData() {
  const network = await getNetwork();
  const { byStudent } = computeFamilies(network);
  const students = network.students.map((s) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    promo: s.promo,
    color: byStudent.get(s.id)?.color ?? "var(--primary)",
  }));
  return <CommandMenu students={students} />;
}

export function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <MobileNav />
      <div className="lg:hidden">
        <Logo />
      </div>
      <div className="flex flex-1 justify-end sm:justify-center lg:justify-start">
        <Suspense fallback={<Skeleton className="h-9 w-9 sm:w-full sm:max-w-md" />}>
          <SearchWithData />
        </Suspense>
      </div>
      <ThemeToggle />
      <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}
