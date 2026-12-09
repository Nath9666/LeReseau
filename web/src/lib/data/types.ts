export type Role = "membre" | "admin";

export interface School {
  id: string;
  /** Identifiant d'URL : /mon-ecole/... */
  slug: string;
  name: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  createdAt: string;
}

/** Lien de parrainage : `parrainId` est le parrain de `filleulId`. */
export interface Relation {
  id: string;
  parrainId: string;
  filleulId: string;
}

export interface Network {
  students: Student[];
  relations: Relation[];
  /** "demo" quand Supabase n'est pas configuré. */
  source: "supabase" | "demo";
}

export interface Viewer {
  email: string | null;
  /** Rôle dans l'école courante. */
  role: Role;
  isDemo: boolean;
}
