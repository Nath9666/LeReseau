import { describe, expect, it } from "vitest";
import { relations } from "@/test/fixtures";
import { checkRelation, isEmail, validateStudent } from "./validation";

describe("checkRelation", () => {
  it("accepte un lien valide", () => {
    expect(checkRelation(relations, "a3", "c1")).toBeNull();
  });
  it("refuse un lien vers soi-même", () => {
    expect(checkRelation(relations, "a1", "a1")).toMatch(/propre parrain/);
  });
  it("refuse un doublon", () => {
    expect(checkRelation(relations, "a1", "a2")).toMatch(/existe déjà/);
  });
  it("refuse une boucle, même indirecte", () => {
    expect(checkRelation(relations, "a2", "a1")).toMatch(/boucle/);
    expect(checkRelation(relations, "a5", "a1")).toMatch(/boucle/);
  });
});

describe("validateStudent", () => {
  it("nettoie les espaces", () => {
    expect(validateStudent({ firstName: "  Jean   Paul ", lastName: " Durand", promo: " 2025 " })).toEqual({
      ok: true,
      value: { firstName: "Jean Paul", lastName: "Durand", promo: "2025" },
    });
  });
  it("refuse une promo invalide ou un nom vide", () => {
    expect(validateStudent({ firstName: "A", lastName: "B", promo: "25" }).ok).toBe(false);
    expect(validateStudent({ firstName: " ", lastName: "B", promo: "2025" }).ok).toBe(false);
  });

  it("accepte un libellé de promo comme « hors école »", () => {
    expect(validateStudent({ firstName: "A", lastName: "B", promo: "hors école" }).ok).toBe(true);
  });
});

describe("isEmail", () => {
  it("valide les adresses simples", () => {
    expect(isEmail("prenom.nom@ecole.fr")).toBe(true);
    expect(isEmail("pas une adresse")).toBe(false);
  });
});
