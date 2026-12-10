import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";
import { planImport, rowsFromCsv, type ImportRow } from "./import";

const row = (line: number, firstName: string, lastName: string, promo: string, parrains: string[] = []): ImportRow => ({
  line,
  firstName,
  lastName,
  promo,
  parrains,
});

describe("rowsFromCsv", () => {
  it("reconnaît les en-têtes avec accents et majuscules", () => {
    const { rows, missing } = rowsFromCsv(parseCsv("Prénom;Nom;Promotion;Parrain(s)\nLucas;Dubois;2025;Camille Martin | Léa Roux"));
    expect(missing).toEqual([]);
    expect(rows).toEqual([row(2, "Lucas", "Dubois", "2025", ["Camille Martin", "Léa Roux"])]);
  });

  it("sépare les parrains sur « et » et la virgule", () => {
    const { rows } = rowsFromCsv([["prenom", "nom", "promo", "parrains"], ["A", "B", "2025", "Camille Martin et Léa Roux, Jo Lee"]]);
    expect(rows[0].parrains).toEqual(["Camille Martin", "Léa Roux", "Jo Lee"]);
  });

  it("signale les colonnes obligatoires manquantes", () => {
    expect(rowsFromCsv([["prenom", "nom"]]).missing).toEqual(["promo"]);
  });
});

describe("planImport", () => {
  const existing = [{ id: "s1", firstName: "Camille", lastName: "Martin", promo: "2024" }];

  it("crée les nouveaux élèves et reconnaît les existants sans tenir compte des accents", () => {
    const plan = planImport([row(2, "camille", "MARTIN", "2024"), row(3, "Lucas", "Dubois", "2025")], existing);
    expect(plan.rows.map((r) => r.status.kind)).toEqual(["existing", "new"]);
    expect(plan.toCreate.map((r) => r.firstName)).toEqual(["Lucas"]);
  });

  it("valide les champs obligatoires, la promo et les doublons", () => {
    const plan = planImport(
      [row(2, "", "Dubois", "2025"), row(3, "Lucas", "Dubois", "25"), row(4, "Léa", "Roux", "2025"), row(5, "Lea", "Roux", "2025")],
      [],
    );
    expect(plan.errors).toBe(3);
    expect(plan.rows.map((r) => r.status.kind)).toEqual(["error", "error", "new", "error"]);
  });

  it("résout les parrains existants et ceux du même fichier", () => {
    const plan = planImport(
      [row(2, "Lucas", "Dubois", "2025", ["Camille Martin"]), row(3, "Zoé", "Petit", "2026", ["Lucas Dubois"])],
      existing,
    );
    expect(plan.links).toEqual([
      { parrain: "s1", filleul: "new:2" },
      { parrain: "new:2", filleul: "new:3" },
    ]);
  });

  it("signale un parrain introuvable ou ambigu", () => {
    const plan = planImport(
      [row(2, "Lucas", "Dubois", "2025", ["Inconnu Total", "Jo Lee"])],
      [
        { id: "j1", firstName: "Jo", lastName: "Lee", promo: "2020" },
        { id: "j2", firstName: "Jo", lastName: "Lee", promo: "2022" },
      ],
    );
    expect(plan.links).toEqual([]);
    expect(plan.rows[0].parrainIssues).toEqual(["Parrain introuvable : Inconnu Total", "Plusieurs élèves s’appellent Jo Lee"]);
  });

  it("n'accepte pas un élève comme son propre parrain", () => {
    const plan = planImport([row(2, "Lucas", "Dubois", "2025", ["Lucas Dubois"])], []);
    expect(plan.links).toEqual([]);
    expect(plan.rows[0].parrainIssues).toHaveLength(1);
  });
});
