import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { demoNetwork, demoSchools } from "./demo";
import { hideReciprocalLinks } from "./reciprocal";
import type { Network, School, Viewer } from "./types";

/** Écoles auxquelles l'utilisateur connecté appartient (filtrées par la RLS). */
export const getSchools = cache(async (): Promise<School[]> => {
  if (!isSupabaseConfigured) return demoSchools;

  const supabase = await createClient();
  const { data, error } = await supabase.from("schools").select("id, slug, name").order("name");
  if (error) throw new Error(error.message);
  return data;
});

/** École correspondant au segment d'URL, ou null si inconnue ou inaccessible. */
export const getSchool = cache(async (slug: string): Promise<School | null> => {
  const schools = await getSchools();
  return schools.find((s) => s.slug === slug) ?? null;
});

/**
 * Charge le réseau actif d'une école en 2 requêtes (au lieu de 2 par
 * relation avec l'ancienne API GraphQL). Les droits sont appliqués par la RLS.
 */
export const getNetwork = cache(async (schoolId: string): Promise<Network> => {
  if (!isSupabaseConfigured) return demoNetwork(schoolId);

  const supabase = await createClient();
  const [studentsRes, relationsRes] = await Promise.all([
    supabase
      .from("students")
      .select("id, first_name, last_name, promo, created_at")
      .eq("school_id", schoolId)
      .eq("archived", false)
      .order("last_name")
      .order("first_name"),
    supabase
      .from("relations")
      .select("id, parrain_id, filliot_id")
      .eq("school_id", schoolId)
      .eq("archived", false),
  ]);

  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (relationsRes.error) throw new Error(relationsRes.error.message);

  const students = studentsRes.data.map((s) => ({
    id: s.id as string,
    firstName: s.first_name as string,
    lastName: s.last_name as string,
    promo: s.promo as string,
    createdAt: s.created_at as string,
  }));
  const active = new Set(students.map((s) => s.id));
  const linked = relationsRes.data
    .map((r) => ({ id: r.id as string, parrainId: r.parrain_id as string, filleulId: r.filliot_id as string }))
    // Ignore les liens vers des élèves archivés (incohérence de l'ancienne API).
    .filter((r) => active.has(r.parrainId) && active.has(r.filleulId));
  // Les liens en retour (« meilleurs potes ») ne sont pas des parrainages.
  const relations = hideReciprocalLinks(students, linked);

  return { students, relations, source: "supabase" };
});

/** Utilisateur connecté et son rôle dans l'école donnée. */
export const getViewer = cache(async (schoolId: string): Promise<Viewer | null> => {
  if (!isSupabaseConfigured) return { email: null, role: "admin", isDemo: true };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", claims.sub)
    .eq("school_id", schoolId)
    .maybeSingle();

  return {
    email: (claims.email as string | undefined) ?? null,
    role: membership?.role === "admin" ? "admin" : "membre",
    isDemo: false,
  };
});
