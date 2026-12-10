import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { computeFamilies } from "@/lib/data/families";
import { getNetwork } from "@/lib/data/network";
import type { School } from "@/lib/data/types";
import { CommandMenu } from "./command-menu";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

async function SearchWithData({ school }: { school: School }) {
  const network = await getNetwork(school.id);
  const { byStudent } = computeFamilies(network);
  const students = network.students.map((s) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    promo: s.promo,
    color: byStudent.get(s.id)?.color ?? "var(--primary)",
  }));
  return <CommandMenu students={students} ecole={school.slug} />;
}

export function Topbar({ school, isAdmin }: { school: School; isAdmin: boolean }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <MobileNav isAdmin={isAdmin} />
      <div className="lg:hidden">
        <Logo href={`/${school.slug}`} />
      </div>
      <div className="flex flex-1 justify-end sm:justify-center lg:justify-start">
        <Suspense fallback={<Skeleton className="h-9 w-9 sm:w-full sm:max-w-md" />}>
          <SearchWithData school={school} />
        </Suspense>
      </div>
      <ThemeToggle />
      <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
        <UserMenu school={school} />
      </Suspense>
    </header>
  );
}

export function TopbarSkeleton() {
  return <header className="sticky top-0 z-30 h-16 border-b bg-background/80" />;
}
