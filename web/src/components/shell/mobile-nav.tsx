"use client";

import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NAV_ITEMS, SECONDARY_NAV } from "./nav-items";

export function MobileNav() {
  const items = [...NAV_ITEMS, ...SECONDARY_NAV];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Ouvrir le menu">
          <MenuIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        {items.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={item.href}>
              {i === NAV_ITEMS.length && <DropdownMenuSeparator />}
              <DropdownMenuItem asChild={!item.soon} disabled={item.soon}>
                {item.soon ? (
                  <span>
                    <Icon /> {item.label}
                    <span className="ml-auto text-[10px] text-muted-foreground">Bientôt</span>
                  </span>
                ) : (
                  <Link href={item.href}>
                    <Icon /> {item.label}
                  </Link>
                )}
              </DropdownMenuItem>
            </div>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
