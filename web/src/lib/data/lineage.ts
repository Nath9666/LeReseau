import type { Network, Student } from "./types";

/** Index de navigation dans le réseau : parrains et filleuls de chaque élève. */
export interface NetworkIndex {
  byId: Map<string, Student>;
  parrains: Map<string, Student[]>;
  filleuls: Map<string, Student[]>;
}

const byName = (a: Student, b: Student) =>
  a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr");

export function indexNetwork({ students, relations }: Pick<Network, "students" | "relations">): NetworkIndex {
  const byId = new Map(students.map((s) => [s.id, s]));
  const parrains = new Map<string, Student[]>();
  const filleuls = new Map<string, Student[]>();
  for (const r of relations) {
    const p = byId.get(r.parrainId);
    const f = byId.get(r.filleulId);
    if (!p || !f) continue;
    parrains.set(f.id, [...(parrains.get(f.id) ?? []), p]);
    filleuls.set(p.id, [...(filleuls.get(p.id) ?? []), f]);
  }
  for (const list of [...parrains.values(), ...filleuls.values()]) list.sort(byName);
  return { byId, parrains, filleuls };
}

/**
 * Ancêtres par niveau : [parrains], [parrains des parrains], …
 * Protégé contre les cycles éventuels dans les données.
 */
export function ancestorLevels(index: NetworkIndex, id: string): Student[][] {
  const levels: Student[][] = [];
  const seen = new Set([id]);
  let frontier = [id];
  while (frontier.length) {
    const next: Student[] = [];
    for (const cur of frontier) {
      for (const p of index.parrains.get(cur) ?? []) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        next.push(p);
      }
    }
    if (!next.length) break;
    levels.push(next);
    frontier = next.map((s) => s.id);
  }
  return levels;
}

export interface TreeNode {
  student: Student;
  children: TreeNode[];
}

/** Arbre des descendants (filleuls, filleuls de filleuls…). */
export function descendantTree(index: NetworkIndex, id: string, seen = new Set<string>([id])): TreeNode[] {
  return (index.filleuls.get(id) ?? [])
    .filter((f) => !seen.has(f.id) && seen.add(f.id))
    .map((f) => ({ student: f, children: descendantTree(index, f.id, seen) }));
}

export function countTree(nodes: TreeNode[]): number {
  return nodes.reduce((n, node) => n + 1 + countTree(node.children), 0);
}

/** Co-filleuls : les autres filleuls des mêmes parrains. */
export function coFilleuls(index: NetworkIndex, id: string): Student[] {
  const result = new Map<string, Student>();
  for (const p of index.parrains.get(id) ?? []) {
    for (const f of index.filleuls.get(p.id) ?? []) if (f.id !== id) result.set(f.id, f);
  }
  return [...result.values()].sort(byName);
}

/** Ensemble des ids de la lignée directe (ancêtres + descendants + l'élève). */
export function lineageIds(index: NetworkIndex, id: string): Set<string> {
  const ids = new Set([id]);
  for (const level of ancestorLevels(index, id)) for (const s of level) ids.add(s.id);
  const walk = (nodes: TreeNode[]) => nodes.forEach((n) => (ids.add(n.student.id), walk(n.children)));
  walk(descendantTree(index, id));
  return ids;
}
