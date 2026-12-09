import {
  BarChart3Icon,
  HomeIcon,
  NetworkIcon,
  PaletteIcon,
  ShieldIcon,
  UsersIcon,
  GitForkIcon,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Écran prévu dans une phase suivante. */
  soon?: boolean;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Accueil", icon: HomeIcon },
  { href: "/explorer", label: "Explorer le réseau", icon: NetworkIcon, soon: true },
  { href: "/lignee", label: "Arbre de lignée", icon: GitForkIcon, soon: true },
  { href: "/annuaire", label: "Annuaire", icon: UsersIcon, soon: true },
  { href: "/statistiques", label: "Statistiques", icon: BarChart3Icon, soon: true },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/admin", label: "Administration", icon: ShieldIcon, soon: true, adminOnly: true },
  { href: "/design", label: "Design system", icon: PaletteIcon },
];
