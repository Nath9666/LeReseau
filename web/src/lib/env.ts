/**
 * Lecture centralisée de la configuration Supabase.
 * Sans variables d'environnement, l'application tourne en « mode démo »
 * avec un jeu de données fictif, pratique pour développer l'UI.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
