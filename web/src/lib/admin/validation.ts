import type { Relation } from "@/lib/data/types";

export interface StudentInput {
  firstName: string;
  lastName: string;
  promo: string;
}

/**
 * Une promo est une année sur 4 chiffres, ou un libellé libre pour les cas
 * particuliers (« hors école »…). Un nombre qui n'est pas une année (« 25 »)
 * est refusé, car c'est presque toujours une faute de frappe.
 */
export function isValidPromo(promo: string): boolean {
  if (/^\d{4}$/.test(promo)) return true;
  return /\p{L}/u.test(promo) && promo.length <= 30;
}

/** Nettoie et valide un élève saisi dans un formulaire. */
export function validateStudent(input: StudentInput): { ok: true; value: StudentInput } | { ok: false; error: string } {
  const value = {
    firstName: input.firstName.trim().replace(/\s+/g, " "),
    lastName: input.lastName.trim().replace(/\s+/g, " "),
    promo: input.promo.trim(),
  };
  if (!value.firstName || !value.lastName) return { ok: false, error: "Le prénom et le nom sont obligatoires." };
  if (value.firstName.length > 80 || value.lastName.length > 80) return { ok: false, error: "Nom trop long (80 caractères max)." };
  if (!isValidPromo(value.promo))
    return { ok: false, error: "La promo doit être une année sur 4 chiffres (ex. 2025) ou un libellé comme « hors école »." };
  return { ok: true, value };
}

/**
 * Vérifie qu'un nouveau lien parrain → filleul est acceptable :
 * pas de lien vers soi-même, pas de doublon, pas de boucle
 * (le parrain ne peut pas être un descendant de son futur filleul).
 */
export function checkRelation(
  relations: Pick<Relation, "parrainId" | "filleulId">[],
  parrainId: string,
  filleulId: string,
): string | null {
  if (parrainId === filleulId) return "Un élève ne peut pas être son propre parrain.";
  if (relations.some((r) => r.parrainId === parrainId && r.filleulId === filleulId)) return "Ce lien existe déjà.";

  const children = new Map<string, string[]>();
  for (const r of relations) children.set(r.parrainId, [...(children.get(r.parrainId) ?? []), r.filleulId]);
  const stack = [filleulId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (id === parrainId) return "Ce lien créerait une boucle : le parrain descend déjà de ce filleul.";
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(children.get(id) ?? []));
  }
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string) => EMAIL.test(value.trim());
