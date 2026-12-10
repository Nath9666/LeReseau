import { describe, expect, it } from "vitest";
import { layoutFamily, CARD_W } from "./layout";

const s = (id: string, generation: number, promo: string) => ({ id, firstName: id, lastName: id, promo, generation });

describe("layoutFamily", () => {
  const students = [s("a1", 0, "2020"), s("a2", 1, "2021"), s("a4", 1, "2021"), s("a3", 2, "2022"), s("a5", 2, "2022")];
  const links = [
    { parrainId: "a1", filleulId: "a2" },
    { parrainId: "a1", filleulId: "a4" },
    { parrainId: "a2", filleulId: "a3" },
    { parrainId: "a2", filleulId: "a5" },
    { parrainId: "a4", filleulId: "a5" },
  ];
  const { nodes, treeLinks, extraLinks, generations } = layoutFamily(students, links);

  it("place chaque élève sur la ligne de sa génération", () => {
    const y = new Map(nodes.map((n) => [n.id, n.y]));
    expect(y.get("a2")).toBe(y.get("a4"));
    expect(y.get("a3")).toBe(y.get("a5"));
    expect(y.get("a1")!).toBeLessThan(y.get("a2")!);
    expect(generations).toBe(3);
  });

  it("ne superpose pas les cartes d'une même ligne", () => {
    const row = nodes.filter((n) => n.generation === 2).map((n) => n.x).sort((a, b) => a - b);
    expect(row[1] - row[0]).toBeGreaterThanOrEqual(CARD_W);
  });

  it("dessine un lien principal par élève et les autres en pointillés", () => {
    expect(treeLinks).toHaveLength(4);
    expect(extraLinks).toHaveLength(1);
  });
});
