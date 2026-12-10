import type { Network, Relation, School, Student } from "./types";

/**
 * Jeu de données fictif et déterministe, utilisé quand Supabase
 * n'est pas configuré (développement local, aperçus).
 */

const FIRST_NAMES = [
  "Camille", "Lucas", "Léa", "Hugo", "Chloé", "Louis", "Manon", "Gabriel", "Inès", "Arthur",
  "Jade", "Jules", "Louise", "Adam", "Emma", "Raphaël", "Alice", "Nathan", "Lina", "Tom",
  "Zoé", "Théo", "Clara", "Noah", "Sarah", "Ethan", "Rose", "Paul", "Anna", "Maël",
  "Juliette", "Sacha", "Lou", "Victor", "Mila", "Enzo", "Ambre", "Léo", "Agathe", "Malo",
];
const LAST_NAMES = [
  "MARTIN", "BERNARD", "DUBOIS", "THOMAS", "ROBERT", "RICHARD", "PETIT", "DURAND", "LEROY", "MOREAU",
  "SIMON", "LAURENT", "LEFEBVRE", "MICHEL", "GARCIA", "DAVID", "BERTRAND", "ROUX", "VINCENT", "FOURNIER",
  "MOREL", "GIRARD", "ANDRE", "MERCIER", "DUPONT", "LAMBERT", "BONNET", "FRANCOIS", "MARTINEZ", "LEGRAND",
];

/** Générateur pseudo-aléatoire à graine (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDemoNetwork(seed: number, prefix: string, roots: number, firstPromo: number): Network {
  const rand = rng(seed);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const students: Student[] = [];
  const relations: Relation[] = [];
  let n = 0;

  // Les fondateurs de famille ont chacun un nom distinct, pour des familles faciles à distinguer.
  const founderNames = [...LAST_NAMES].sort(() => rand() - 0.5);
  const makeStudent = (promo: number, founder = false): Student => {
    n += 1;
    const s: Student = {
      id: `${prefix}-${n.toString().padStart(3, "0")}`,
      firstName: pick(FIRST_NAMES),
      lastName: founder && founderNames.length ? founderNames.pop()! : pick(LAST_NAMES),
      promo: String(promo),
      createdAt: new Date(Date.UTC(promo - 3, 8, 1 + (n % 28))).toISOString(),
    };
    students.push(s);
    return s;
  };

  let previous = Array.from({ length: roots }, () => makeStudent(firstPromo, true));

  for (let promo = firstPromo + 1; promo <= 2026; promo++) {
    const current: Student[] = [];
    for (const parrain of previous) {
      // Chaque élève a 0 à 3 filleuls dans la promo suivante.
      const r = rand();
      const count = r < 0.15 ? 0 : r < 0.6 ? 1 : r < 0.9 ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const filleul = makeStudent(promo);
        current.push(filleul);
        relations.push({ id: `${prefix}-rel-${relations.length + 1}`, parrainId: parrain.id, filleulId: filleul.id });
      }
    }
    // Quelques élèves sans parrain démarrent de nouvelles familles.
    const newcomers = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < newcomers; i++) current.push(makeStudent(promo, true));
    // Limiter la taille pour garder une démo lisible.
    // Mélange avant de couper pour ne pas favoriser une seule famille.
    previous = current
      .map((st) => ({ st, k: rand() }))
      .sort((x, y) => x.k - y.k)
      .slice(0, 14)
      .map(({ st }) => st);
  }

  // Supprimer les doublons éventuels de relation.
  const seen = new Set<string>();
  const unique = relations.filter((r) => {
    const key = `${r.parrainId}>${r.filleulId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { students, relations: unique, source: "demo" };
}

export const demoSchools: School[] = [
  { id: "ecole-demo", slug: "ecole-demo", name: "École démo" },
  { id: "autre-ecole", slug: "autre-ecole", name: "Autre école" },
];

const networks: Record<string, Network> = {
  "ecole-demo": buildDemoNetwork(2026, "demo", 6, 2019),
  "autre-ecole": buildDemoNetwork(7, "autre", 3, 2022),
};

export function demoNetwork(schoolId: string): Network {
  return networks[schoolId] ?? { students: [], relations: [], source: "demo" };
}
