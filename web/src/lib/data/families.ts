import type { Network, Student } from "./types";

/**
 * Une « famille » est un ensemble d'élèves reliés par des liens
 * de parrainage (composante connexe du graphe).
 */
export interface Family {
  id: string;
  /** Fondateur : l'élève le plus ancien de la famille. */
  founder: Student;
  members: Student[];
  color: string;
  /** Nombre de générations (profondeur maximale + 1). */
  generations: number;
}

/** Hash FNV-1a 32 bits : même entrée, même sortie, partout. */
function hash(value: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Couleur stable d'une famille. Avec `rank` (ordre d'ancienneté), les teintes
 * sont espacées par l'angle d'or pour éviter que deux familles se ressemblent ;
 * sinon la teinte est dérivée de l'id du fondateur.
 * Luminosité et saturation fixes pour garder un bon contraste avec du texte blanc.
 */
export function familyColor(key: string, rank?: number) {
  const hue = rank === undefined ? hash(key) % 360 : Math.round((20 + rank * 137.508) % 360);
  return `oklch(0.58 0.15 ${hue})`;
}

export interface FamilyIndex {
  families: Family[];
  byStudent: Map<string, Family>;
  /** Génération de chaque élève dans sa famille (0 = sans parrain). */
  generation: Map<string, number>;
}

export function computeFamilies({ students, relations }: Pick<Network, "students" | "relations">): FamilyIndex {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root)!;
    // Compression de chemin.
    let cur = x;
    while (parent.get(cur) !== root) {
      const next = parent.get(cur)!;
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };

  for (const s of students) parent.set(s.id, s.id);
  for (const r of relations) {
    if (!parent.has(r.parrainId) || !parent.has(r.filleulId)) continue;
    const a = find(r.parrainId);
    const b = find(r.filleulId);
    if (a !== b) parent.set(a, b);
  }

  const groups = new Map<string, Student[]>();
  for (const s of students) {
    const root = find(s.id);
    const list = groups.get(root) ?? [];
    list.push(s);
    groups.set(root, list);
  }

  // Générations : distance au plus proche ancêtre sans parrain (parcours en
  // largeur, chaque élève visité une seule fois). Résiste aux boucles des
  // données (A parrain de B et B parrain de A) : une boucle sans aucun
  // élève « racine » démarre de son membre le plus ancien.
  const children = new Map<string, string[]>();
  const hasParrain = new Set<string>();
  for (const r of relations) {
    if (!parent.has(r.parrainId) || !parent.has(r.filleulId)) continue;
    children.set(r.parrainId, [...(children.get(r.parrainId) ?? []), r.filleulId]);
    hasParrain.add(r.filleulId);
  }
  const generation = new Map<string, number>();
  const spread = (roots: string[]) => {
    const queue = roots.filter((id) => !generation.has(id));
    for (const id of queue) generation.set(id, 0);
    for (let i = 0; i < queue.length; i++) {
      const g = generation.get(queue[i])!;
      for (const child of children.get(queue[i]) ?? []) {
        if (generation.has(child)) continue;
        generation.set(child, g + 1);
        queue.push(child);
      }
    }
  };
  spread(students.filter((s) => !hasParrain.has(s.id)).map((s) => s.id));
  const seniority = (a: Student, b: Student) =>
    a.promo.localeCompare(b.promo) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
  for (const s of [...students].sort(seniority)) if (!generation.has(s.id)) spread([s.id]);

  const families: Family[] = [];
  const byStudent = new Map<string, Family>();
  for (const members of groups.values()) {
    const sorted = [...members].sort(
      (a, b) => a.promo.localeCompare(b.promo) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
    const founder = sorted[0];
    const family: Family = {
      id: founder.id,
      founder,
      members: sorted,
      color: familyColor(founder.id),
      generations: Math.max(...sorted.map((m) => generation.get(m.id) ?? 0)) + 1,
    };
    families.push(family);
    for (const m of members) byStudent.set(m.id, family);
  }

  // Couleurs : angle d'or sur l'ordre d'ancienneté des fondateurs.
  // Une nouvelle famille, forcément plus récente, ne change pas les couleurs existantes.
  [...families]
    .sort((a, b) => a.founder.createdAt.localeCompare(b.founder.createdAt) || a.id.localeCompare(b.id))
    .forEach((f, i) => {
      f.color = familyColor(f.id, i);
    });

  families.sort((a, b) => b.members.length - a.members.length);
  return { families, byStudent, generation };
}

/** Nom d'affichage d'une famille : « Famille Martin ». */
export function familyName(family: Family) {
  const n = family.founder.lastName;
  return `Famille ${n.charAt(0)}${n.slice(1).toLowerCase()}`;
}
