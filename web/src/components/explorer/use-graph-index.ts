import { useMemo } from "react";
import type { GraphLink, GraphStudent } from "./types";

/** Voisinage de chaque élève dans le graphe (parrains et filleuls). */
export function useGraphIndex(students: GraphStudent[], links: GraphLink[]) {
  return useMemo(() => {
    const byId = new Map(students.map((s) => [s.id, s]));
    const parrains = new Map<string, string[]>();
    const filleuls = new Map<string, string[]>();
    for (const l of links) {
      parrains.set(l.target, [...(parrains.get(l.target) ?? []), l.source]);
      filleuls.set(l.source, [...(filleuls.get(l.source) ?? []), l.target]);
    }
    const neighbors = (id: string) => new Set([id, ...(parrains.get(id) ?? []), ...(filleuls.get(id) ?? [])]);
    const lineage = (id: string) => {
      const ids = new Set([id]);
      const walk = (start: string, map: Map<string, string[]>) => {
        const stack = [start];
        while (stack.length) {
          const cur = stack.pop()!;
          for (const next of map.get(cur) ?? []) {
            if (!ids.has(next)) {
              ids.add(next);
              stack.push(next);
            }
          }
        }
      };
      walk(id, parrains);
      walk(id, filleuls);
      return ids;
    };
    return { byId, parrains, filleuls, neighbors, lineage };
  }, [students, links]);
}

export type GraphIndex = ReturnType<typeof useGraphIndex>;
