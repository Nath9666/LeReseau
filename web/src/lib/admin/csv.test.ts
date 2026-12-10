import { describe, expect, it } from "vitest";
import { CSV_TEMPLATE, parseCsv } from "./csv";

describe("parseCsv", () => {
  it("détecte le point-virgule (export Excel français)", () => {
    expect(parseCsv("prenom;nom;promo\nCamille;Martin;2024")).toEqual([
      ["prenom", "nom", "promo"],
      ["Camille", "Martin", "2024"],
    ]);
  });

  it("détecte la virgule", () => {
    expect(parseCsv("prenom,nom,promo\r\nLucas,Dubois,2025\r\n")).toEqual([
      ["prenom", "nom", "promo"],
      ["Lucas", "Dubois", "2025"],
    ]);
  });

  it("gère les guillemets, guillemets doublés et séparateurs entre guillemets", () => {
    expect(parseCsv('nom,note\n"Martin, Camille","il dit ""salut"""')).toEqual([
      ["nom", "note"],
      ["Martin, Camille", 'il dit "salut"'],
    ]);
  });

  it("retire le BOM et ignore les lignes vides", () => {
    expect(parseCsv("﻿a;b\n\n;\n1;2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("lit le modèle fourni", () => {
    expect(parseCsv(CSV_TEMPLATE)).toHaveLength(3);
  });
});
