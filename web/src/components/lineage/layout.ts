import { stratify, tree } from "d3-hierarchy";

export interface TreeStudent {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  generation: number;
}

export interface TreeLink {
  parrainId: string;
  filleulId: string;
}

export const CARD_W = 176;
export const CARD_H = 52;
const GAP_X = 20;
const ROW_H = 104;
const ROOT = "__racine__";

export interface PlacedNode extends TreeStudent {
  x: number;
  y: number;
}

/**
 * Dispose une famille en arbre, de haut en bas, une ligne par génération.
 * Un élève qui a plusieurs parrains est rattaché au plus proche ; les autres
 * liens sont dessinés à part (en pointillés).
 */
export function layoutFamily(students: TreeStudent[], links: TreeLink[]) {
  const byId = new Map(students.map((s) => [s.id, s]));
  const parentsOf = new Map<string, string[]>();
  for (const l of links) {
    if (!byId.has(l.parrainId) || !byId.has(l.filleulId)) continue;
    parentsOf.set(l.filleulId, [...(parentsOf.get(l.filleulId) ?? []), l.parrainId]);
  }

  const primary = new Map<string, string>();
  for (const s of students) {
    const parents = parentsOf.get(s.id) ?? [];
    // Le parrain de la génération précédente : garantit une ligne par génération.
    const best = parents
      .map((id) => byId.get(id)!)
      .sort((a, b) => b.generation - a.generation || a.lastName.localeCompare(b.lastName, "fr"))[0];
    if (best && best.generation < s.generation) primary.set(s.id, best.id);
  }

  const rows = [
    { id: ROOT, parentId: null as string | null },
    ...students
      .slice()
      .sort((a, b) => a.promo.localeCompare(b.promo) || a.lastName.localeCompare(b.lastName, "fr"))
      .map((s) => ({ id: s.id, parentId: primary.get(s.id) ?? ROOT })),
  ];

  const root = stratify<(typeof rows)[number]>()
    .id((d) => d.id)
    .parentId((d) => d.parentId)(rows);
  tree<(typeof rows)[number]>()
    .nodeSize([CARD_W + GAP_X, ROW_H])
    .separation((a, b) => (a.parent === b.parent ? 1 : 1.15))(root);

  const nodes: PlacedNode[] = [];
  root.each((n) => {
    if (n.id === ROOT) return;
    nodes.push({ ...byId.get(n.id!)!, x: n.x!, y: (n.depth - 1) * ROW_H });
  });
  const placed = new Map(nodes.map((n) => [n.id, n]));

  const treeLinks: [PlacedNode, PlacedNode][] = [];
  const extraLinks: [PlacedNode, PlacedNode][] = [];
  for (const l of links) {
    const p = placed.get(l.parrainId);
    const f = placed.get(l.filleulId);
    if (!p || !f) continue;
    (primary.get(f.id) === p.id ? treeLinks : extraLinks).push([p, f]);
  }

  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const bounds = {
    x0: Math.min(...xs) - CARD_W / 2,
    x1: Math.max(...xs) + CARD_W / 2,
    y0: Math.min(...ys),
    y1: Math.max(...ys) + CARD_H,
  };
  const generations = Math.max(...students.map((s) => s.generation)) - Math.min(...students.map((s) => s.generation)) + 1;
  return { nodes, treeLinks, extraLinks, bounds, generations };
}
