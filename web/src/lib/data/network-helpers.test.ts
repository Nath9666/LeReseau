import { describe, expect, it } from "vitest";
import { relations, students } from "@/test/fixtures";
import { computeFamilies, familyColor } from "./families";
import { hideReciprocalLinks } from "./reciprocal";
import { ancestorLevels, coFilleuls, countTree, descendantTree, indexNetwork, lineageIds } from "./lineage";

const network = { students, relations };

describe("computeFamilies", () => {
  const { families, byStudent, generation } = computeFamilies(network);

  it("regroupe les élèves reliés", () => {
    expect(families).toHaveLength(3);
    expect(byStudent.get("a5")).toBe(byStudent.get("a1"));
    expect(byStudent.get("b2")).not.toBe(byStudent.get("a1"));
  });

  it("désigne le plus ancien comme fondateur et compte les générations", () => {
    const a = byStudent.get("a3")!;
    expect(a.founder.id).toBe("a1");
    expect(a.members).toHaveLength(5);
    expect(a.generations).toBe(3);
    expect(generation.get("a1")).toBe(0);
    expect(generation.get("a3")).toBe(2);
  });

  it("donne des couleurs distinctes et stables", () => {
    const colors = new Set(families.map((f) => f.color));
    expect(colors.size).toBe(families.length);
    expect(computeFamilies(network).byStudent.get("a1")!.color).toBe(byStudent.get("a1")!.color);
    expect(familyColor("x")).toBe(familyColor("x"));
  });
});

describe("lineage", () => {
  const index = indexNetwork(network);

  it("liste les ancêtres par niveau", () => {
    expect(ancestorLevels(index, "a5").map((l) => l.map((s) => s.id).sort())).toEqual([["a2", "a4"], ["a1"]]);
  });

  it("construit l'arbre des descendants sans doublon", () => {
    const tree = descendantTree(index, "a1");
    expect(countTree(tree)).toBe(4);
  });

  it("trouve les co-filleuls", () => {
    expect(coFilleuls(index, "a3").map((s) => s.id)).toEqual(["a5"]);
  });

  it("résiste aux cycles dans les données", () => {
    const looped = indexNetwork({ students, relations: [...relations, { id: "x", parrainId: "a3", filleulId: "a1" }] });
    expect(lineageIds(looped, "a1").size).toBe(5);
  });
});

describe("données avec boucles", () => {
  it("calcule les générations sans boucler à l’infini", () => {
    const looped = [...relations, { id: "x", parrainId: "a3", filleulId: "a1" }, { id: "y", parrainId: "b2", filleulId: "b1" }];
    const { generation, byStudent } = computeFamilies({ students, relations: looped });
    expect(generation.get("a1")).toBe(0);
    expect(generation.get("a3")).toBe(2);
    // Boucle fermée b1 <-> b2 : le plus ancien (b1, 2019) devient la racine.
    expect(generation.get("b1")).toBe(0);
    expect(generation.get("b2")).toBe(1);
    expect(byStudent.get("b1")!.generations).toBe(2);
  });
});

describe("hideReciprocalLinks", () => {
  const people = [
    { id: "old", promo: "2023" },
    { id: "young", promo: "2025" },
    { id: "x", promo: "2025" },
    { id: "y", promo: "2025" },
    { id: "out", promo: "hors école" },
  ];
  const link = (parrainId: string, filleulId: string) => ({ parrainId, filleulId });

  it("garde le vrai parrainage et masque le lien d'amitié", () => {
    const kept = hideReciprocalLinks(people, [link("old", "young"), link("young", "old"), link("x", "out")]);
    expect(kept).toEqual([link("old", "young"), link("x", "out")]);
  });

  it("masque les deux liens quand on ne peut pas trancher", () => {
    expect(hideReciprocalLinks(people, [link("x", "y"), link("y", "x"), link("out", "x"), link("x", "out")])).toEqual([]);
  });
});
