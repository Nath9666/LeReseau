import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { demoSchools } from "@/lib/data/demo";
import type { School } from "@/lib/data/types";
import { createClient } from "@/lib/supabase/server";

/**
 * Écoles proposées dans la liste déroulante de l'inscription.
 * Lisibles sans compte via une fonction SQL qui ne renvoie que le nom
 * et l'identifiant d'URL (la RLS cache le reste).
 */
export const getSignupSchools = cache(async (): Promise<School[]> => {
  if (!isSupabaseConfigured) return demoSchools;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_schools_for_signup");
  if (error) {
    console.error("[inscription] list_schools_for_signup", error.code, error.message);
    return [];
  }
  return (data ?? []) as School[];
});
