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
  /** Chemin relatif à l'école (« » = accueil de l'école), sauf si `global`. */
  href: string;
  /** Page hors école, chemin absolu. */
  global?: boolean;
  label: string;
  icon: LucideIcon;
  /** Écran prévu dans une phase suivante. */
  soon?: boolean;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "", label: "Accueil", icon: HomeIcon },
  { href: "/explorer", label: "Explorer le réseau", icon: NetworkIcon },
  { href: "/lignee", label: "Arbre de lignée", icon: GitForkIcon },
  { href: "/annuaire", label: "Annuaire", icon: UsersIcon },
  { href: "/statistiques", label: "Statistiques", icon: BarChart3Icon },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/admin", label: "Administration", icon: ShieldIcon, adminOnly: true },
  { href: "/design", label: "Design system", icon: PaletteIcon, global: true },
];

/** La page « Design system » est un outil de développement : masquée en production. */
const SHOW_DESIGN = process.env.NODE_ENV !== "production";

/** Liens secondaires visibles selon le rôle. */
export const secondaryNav = (isAdmin: boolean) =>
  SECONDARY_NAV.filter((item) => (!item.adminOnly || isAdmin) && (item.href !== "/design" || SHOW_DESIGN));

/** Construit l'URL d'un élément de navigation pour une école. */
export function navHref(item: Pick<NavItem, "href" | "global">, ecole: string) {
  return item.global ? item.href : `/${ecole}${item.href}`;
}
