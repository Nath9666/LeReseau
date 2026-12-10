import type { Relation, Student } from "@/lib/data/types";

export const student = (id: string, firstName: string, lastName: string, promo: string): Student => ({
  id,
  firstName,
  lastName,
  promo,
  createdAt: "2026-01-01",
});

export const link = (parrainId: string, filleulId: string): Relation => ({ id: `${parrainId}-${filleulId}`, parrainId, filleulId });

/**
 * Famille A : a1 → a2 → a3, a1 → a4, a2 → a5 et a4 → a5 (deux parrains).
 * Famille B : b1 → b2. Élève isolé : c1.
 */
export const students = [
  student("a1", "Alice", "Arnaud", "2020"),
  student("a2", "Bruno", "Blanc", "2021"),
  student("a3", "Chloé", "Carré", "2022"),
  student("a4", "David", "Dupont", "2021"),
  student("a5", "Émilie", "Élan", "2022"),
  student("b1", "Fanny", "Faure", "2019"),
  student("b2", "Gaël", "Garnier", "2020"),
  student("c1", "Hélène", "Henry", "2023"),
];

export const relations = [link("a1", "a2"), link("a2", "a3"), link("a1", "a4"), link("a2", "a5"), link("a4", "a5"), link("b1", "b2")];
