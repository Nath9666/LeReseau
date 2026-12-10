import { normalize } from "@/lib/utils";
import { isValidPromo } from "./validation";

export interface ImportRow {
  line: number;
  firstName: string;
  lastName: string;
  promo: string;
  /** Noms complets des parrains, « Prénom Nom ». */
  parrains: string[];
}

export interface ExistingStudent {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
}

export type RowStatus =
  | { kind: "new" }
  | { kind: "existing"; id: string }
  | { kind: "error"; message: string };

export interface ImportPlan {
  rows: (ImportRow & { status: RowStatus; parrainIssues: string[] })[];
  toCreate: ImportRow[];
  /** Liens à créer, désignés par clé « prénom nom promo » ou id existant. */
  links: { parrain: string; filleul: string }[];
  errors: number;
}

const HEADERS = {
  firstName: ["prenom", "first_name", "firstname"],
  lastName: ["nom", "last_name", "lastname", "nom de famille"],
  promo: ["promo", "promotion", "annee"],
  parrains: ["parrains", "parrain", "parrain(s)"],
};

export const keyOf = (s: { firstName: string; lastName: string }) => normalize(`${s.firstName} ${s.lastName}`);

/** Transforme les lignes CSV brutes en lignes typées. La 1re ligne doit être l'en-tête. */
export function rowsFromCsv(table: string[][]): { rows: ImportRow[]; missing: string[] } {
  const [header = [], ...data] = table;
  const cols = header.map((h) => normalize(h));
  const find = (names: string[]) => cols.findIndex((c) => names.includes(c));
  const idx = {
    firstName: find(HEADERS.firstName),
    lastName: find(HEADERS.lastName),
    promo: find(HEADERS.promo),
    parrains: find(HEADERS.parrains),
  };
  const missing = (["firstName", "lastName", "promo"] as const)
    .filter((k) => idx[k] < 0)
    .map((k) => HEADERS[k][0]);
  if (missing.length) return { rows: [], missing };

  const rows = data.map((r, i) => ({
    line: i + 2,
    firstName: r[idx.firstName] ?? "",
    lastName: r[idx.lastName] ?? "",
    promo: r[idx.promo] ?? "",
    parrains:
      idx.parrains >= 0
        ? (r[idx.parrains] ?? "")
            .split(/[|/]|\s+et\s+|,(?=\s*\S)/)
            .map((p) => p.trim())
            .filter(Boolean)
        : [],
  }));
  return { rows, missing: [] };
}

/**
 * Prépare un import : détecte les doublons et les erreurs, et résout chaque
 * parrain parmi les élèves existants ou importés. Fonction pure, testée.
 */
export function planImport(rows: ImportRow[], existing: ExistingStudent[]): ImportPlan {
  const existingByKey = new Map<string, ExistingStudent[]>();
  for (const s of existing) existingByKey.set(keyOf(s), [...(existingByKey.get(keyOf(s)) ?? []), s]);

  const seen = new Set<string>();
  const planned = rows.map((r) => {
    const firstName = r.firstName.trim();
    const lastName = r.lastName.trim();
    const promo = r.promo.trim();
    let status: RowStatus;
    if (!firstName || !lastName || !promo) status = { kind: "error", message: "Prénom, nom et promo sont obligatoires." };
    else if (!isValidPromo(promo)) status = { kind: "error", message: "La promo doit être une année (ex. 2025) ou un libellé comme « hors école »." };
    else if (seen.has(`${keyOf(r)}|${promo}`)) status = { kind: "error", message: "Ligne en double dans le fichier." };
    else {
      const match = existingByKey.get(keyOf(r))?.find((s) => s.promo === promo);
      status = match ? { kind: "existing", id: match.id } : { kind: "new" };
    }
    seen.add(`${keyOf(r)}|${promo}`);
    return { ...r, firstName, lastName, promo, status, parrainIssues: [] as string[] };
  });

  // Index des personnes connues après import : existantes + nouvelles lignes valides.
  const known = new Map<string, string[]>(); // clé nom -> identifiants (id existant ou "new:ligne")
  for (const s of existing) known.set(keyOf(s), [...(known.get(keyOf(s)) ?? []), s.id]);
  for (const r of planned) {
    if (r.status.kind === "new") known.set(keyOf(r), [...(known.get(keyOf(r)) ?? []), `new:${r.line}`]);
  }

  const links: ImportPlan["links"] = [];
  for (const r of planned) {
    if (r.status.kind === "error") continue;
    const self = r.status.kind === "existing" ? r.status.id : `new:${r.line}`;
    for (const name of r.parrains) {
      const ids = (known.get(normalize(name)) ?? []).filter((id) => id !== self);
      if (ids.length === 0) r.parrainIssues.push(`Parrain introuvable : ${name}`);
      else if (ids.length > 1) r.parrainIssues.push(`Plusieurs élèves s’appellent ${name}`);
      else links.push({ parrain: ids[0], filleul: self });
    }
  }

  return {
    rows: planned,
    toCreate: planned.filter((r) => r.status.kind === "new"),
    links,
    errors: planned.filter((r) => r.status.kind === "error").length,
  };
}
