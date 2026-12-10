import "server-only";

/**
 * Lecture centralisée de la configuration Supabase, côté serveur uniquement.
 * Le navigateur ne parle jamais à Supabase : toutes les requêtes passent par
 * les Server Components et Server Actions, puis par la RLS.
 * Sans variables d'environnement, l'application tourne en « mode démo ».
 *
 * Les anciens noms NEXT_PUBLIC_* restent acceptés, mais ne sont référencés
 * que dans ce module serveur : ils ne sont donc pas envoyés au navigateur.
 */
export const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  // Nom créé par l'intégration Supabase de Vercel.
  process.env.SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
