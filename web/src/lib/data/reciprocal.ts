import type { Relation, Student } from "./types";

/**
 * Masque les liens réciproques (A parraine B et B parraine A).
 *
 * Dans les données, un lien en retour signifie « on est meilleurs potes »,
 * pas un vrai parrainage. Pour garder l'arbre lisible :
 * - si les deux promos sont des années différentes, on garde le lien où le
 *   parrain est le plus ancien et on masque l'autre ;
 * - sinon (même promo, promo non datée), on masque les deux.
 *
 * Les données ne sont pas modifiées : seul l'affichage est concerné.
 */
export function hideReciprocalLinks<R extends Pick<Relation, "parrainId" | "filleulId">>(
  students: Pick<Student, "id" | "promo">[],
  relations: R[],
): R[] {
  const promo = new Map(students.map((s) => [s.id, s.promo]));
  const keys = new Set(relations.map((r) => `${r.parrainId}>${r.filleulId}`));
  const year = (id: string) => {
    const p = promo.get(id) ?? "";
    return /^\d{4}$/.test(p) ? Number(p) : null;
  };

  return relations.filter((r) => {
    if (!keys.has(`${r.filleulId}>${r.parrainId}`)) return true;
    const parrain = year(r.parrainId);
    const filleul = year(r.filleulId);
    return parrain !== null && filleul !== null && parrain < filleul;
  });
}
