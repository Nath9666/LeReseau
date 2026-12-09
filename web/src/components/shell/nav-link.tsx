"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { navHref, type NavItem } from "./nav-items";

export function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const { ecole } = useParams<{ ecole?: string }>();
  const href = navHref(item, ecole ?? "");
  const active = item.href === "" ? pathname === href : pathname.startsWith(href);
  const Icon = item.icon;

  if (item.soon) {
    return (
      <span
        aria-disabled
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground/70 select-none"
      >
        <Icon className="size-4" />
        <span className="flex-1">{item.label}</span>
        <Badge variant="outline" className="px-1.5 text-[10px]">Bientôt</Badge>
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
        active && "bg-sidebar-accent text-foreground",
      )}
    >
      <Icon className={cn("size-4", active && "text-primary")} />
      {item.label}
    </Link>
  );
}
