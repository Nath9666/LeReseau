"use client";

import type { School } from "@/lib/data/types";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { NAV_ITEMS, secondaryNav } from "./nav-items";
import { SchoolSwitcher } from "./school-switcher";

export function Sidebar({ school, schools, isAdmin }: { school: School; schools: School[]; isAdmin: boolean }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo href={`/${school.slug}`} />
      </div>
      <div className="px-3 pb-2">
        <SchoolSwitcher current={school} schools={schools} />
      </div>
      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-1 px-3 py-2">
        <p className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">Réseau</p>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}
        <div className="mt-auto flex flex-col gap-1 pb-3">
          {secondaryNav(isAdmin).map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </div>
      </nav>
    </aside>
  );
}

export function SidebarSkeleton() {
  return <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-sidebar lg:block" />;
}
