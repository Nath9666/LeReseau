import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { demoNetwork } from "./demo";
import type { Network, Viewer } from "./types";

/**
 * Charge tout le réseau actif en 2 requêtes (au lieu de 2 par relation
 * avec l'ancienne API GraphQL). Les droits sont appliqués par la RLS.
 */
export async function getNetwork(): Promise<Network> {
  if (!isSupabaseConfigured) return demoNetwork;

  const supabase = await createClient();
  const [studentsRes, relationsRes] = await Promise.all([
    supabase
      .from("students")
      .select("id, first_name, last_name, promo, created_at")
      .eq("archived", false)
      .order("last_name")
      .order("first_name"),
    supabase.from("relations").select("id, parrain_id, filliot_id").eq("archived", false),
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
  const relations = relationsRes.data
    .map((r) => ({ id: r.id as string, parrainId: r.parrain_id as string, filleulId: r.filliot_id as string }))
    // Ignore les liens vers des élèves archivés (incohérence de l'ancienne API).
    .filter((r) => active.has(r.parrainId) && active.has(r.filleulId));

  return { students, relations, source: "supabase" };
}

/** Utilisateur connecté et son rôle. */
export async function getViewer(): Promise<Viewer | null> {
  if (!isSupabaseConfigured) return { email: null, role: "admin", isDemo: true };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    email: (claims.email as string | undefined) ?? null,
    role: profile?.role === "admin" ? "admin" : "membre",
    isDemo: false,
  };
}
