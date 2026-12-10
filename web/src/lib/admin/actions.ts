"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/env";
import { getSchool, getViewer } from "@/lib/data/network";
import { createClient } from "@/lib/supabase/server";
import type { Role, School } from "@/lib/data/types";
import { planImport, type ImportRow } from "./import";
import { checkRelation, isEmail, validateStudent, type StudentInput } from "./validation";

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

const DEMO: ActionResult = { ok: false, error: "Mode démo : les modifications sont désactivées." };
const fail = (error: string): ActionResult => ({ ok: false, error });

/**
 * Chaque action revérifie côté serveur que l'utilisateur est admin de l'école,
 * puis la RLS de Supabase applique les mêmes règles une seconde fois.
 */
type AdminContext =
  | { error: ActionResult }
  | { error: null; school: School; supabase: Awaited<ReturnType<typeof createClient>> };

async function requireAdmin(slug: string): Promise<AdminContext> {
  if (!isSupabaseConfigured) return { error: DEMO };
  const school = await getSchool(slug);
  if (!school) return { error: fail("École introuvable.") };
  const viewer = await getViewer(school.id);
  if (viewer?.role !== "admin") return { error: fail("Réservé aux administrateurs de l’école.") };
  return { error: null, school, supabase: await createClient() };
}

function done(slug: string, message: string): ActionResult {
  revalidatePath(`/${slug}`, "layout");
  return { ok: true, message };
}

/* ----------------------------- Élèves ----------------------------- */

export async function createStudent(slug: string, input: StudentInput): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const v = validateStudent(input);
  if (!v.ok) return fail(v.error);
  const { error } = await ctx.supabase.from("students").insert({
    school_id: ctx.school.id,
    first_name: v.value.firstName,
    last_name: v.value.lastName,
    promo: v.value.promo,
  });
  if (error) return fail(error.message);
  return done(slug, `${v.value.firstName} ${v.value.lastName} a été ajouté·e.`);
}

export async function updateStudent(slug: string, id: string, input: StudentInput): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const v = validateStudent(input);
  if (!v.ok) return fail(v.error);
  const { error } = await ctx.supabase
    .from("students")
    .update({ first_name: v.value.firstName, last_name: v.value.lastName, promo: v.value.promo })
    .eq("id", id)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, "Fiche mise à jour.");
}

export async function setStudentArchived(slug: string, id: string, archived: boolean): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const { error } = await ctx.supabase
    .from("students")
    .update({ archived })
    .eq("id", id)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, archived ? "Élève archivé·e. Ses liens sont masqués." : "Élève restauré·e.");
}

/* ------------------------------ Liens ------------------------------ */

async function activeRelations(supabase: Awaited<ReturnType<typeof createClient>>, schoolId: string) {
  const { data, error } = await supabase
    .from("relations")
    .select("id, parrain_id, filliot_id, archived")
    .eq("school_id", schoolId);
  if (error) throw new Error(error.message);
  return data.map((r) => ({
    id: r.id as string,
    parrainId: r.parrain_id as string,
    filleulId: r.filliot_id as string,
    archived: Boolean(r.archived),
  }));
}

export async function addRelation(slug: string, parrainId: string, filleulId: string): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const all = await activeRelations(ctx.supabase, ctx.school.id);
  const problem = checkRelation(all.filter((r) => !r.archived), parrainId, filleulId);
  if (problem) return fail(problem);

  // Un lien supprimé auparavant est simplement réactivé.
  const previous = all.find((r) => r.archived && r.parrainId === parrainId && r.filleulId === filleulId);
  const { error } = previous
    ? await ctx.supabase.from("relations").update({ archived: false }).eq("id", previous.id)
    : await ctx.supabase
        .from("relations")
        .insert({ school_id: ctx.school.id, parrain_id: parrainId, filliot_id: filleulId });
  if (error) return fail(error.message);
  return done(slug, "Lien de parrainage ajouté.");
}

export async function removeRelation(slug: string, relationId: string): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const { error } = await ctx.supabase
    .from("relations")
    .update({ archived: true })
    .eq("id", relationId)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, "Lien supprimé.");
}

/* ------------------------------ Import ----------------------------- */

export async function importStudents(slug: string, rows: ImportRow[]): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  if (rows.length > 2000) return fail("2 000 lignes maximum par import.");

  // Le plan est recalculé côté serveur à partir des données actuelles :
  // on ne fait jamais confiance à la prévisualisation envoyée par le navigateur.
  const { data: existing, error: readError } = await ctx.supabase
    .from("students")
    .select("id, first_name, last_name, promo")
    .eq("school_id", ctx.school.id)
    .eq("archived", false);
  if (readError) return fail(readError.message);
  const plan = planImport(
    rows,
    existing.map((s) => ({ id: s.id, firstName: s.first_name, lastName: s.last_name, promo: s.promo })),
  );

  const idByLine = new Map<string, string>();
  if (plan.toCreate.length) {
    const { data, error } = await ctx.supabase
      .from("students")
      .insert(
        plan.toCreate.map((r) => ({
          school_id: ctx.school.id,
          first_name: r.firstName,
          last_name: r.lastName,
          promo: r.promo,
        })),
      )
      .select("id");
    if (error) return fail(error.message);
    // PostgREST renvoie les lignes dans l'ordre d'insertion.
    data.forEach((s, i) => idByLine.set(`new:${plan.toCreate[i].line}`, s.id as string));
  }

  const resolve = (id: string) => idByLine.get(id) ?? id;
  const current = (await activeRelations(ctx.supabase, ctx.school.id)).filter((r) => !r.archived);
  const toLink: { parrain_id: string; filliot_id: string; school_id: string }[] = [];
  let skipped = 0;
  for (const link of plan.links) {
    const parrainId = resolve(link.parrain);
    const filleulId = resolve(link.filleul);
    if (checkRelation(current, parrainId, filleulId)) {
      skipped++;
      continue;
    }
    current.push({ id: "", parrainId, filleulId, archived: false });
    toLink.push({ parrain_id: parrainId, filliot_id: filleulId, school_id: ctx.school.id });
  }
  if (toLink.length) {
    const { error } = await ctx.supabase.from("relations").insert(toLink);
    if (error) return fail(error.message);
  }

  const parts = [`${plan.toCreate.length} élève(s) créé(s)`, `${toLink.length} lien(s) ajouté(s)`];
  if (plan.errors) parts.push(`${plan.errors} ligne(s) ignorée(s)`);
  if (skipped) parts.push(`${skipped} lien(s) déjà présent(s)`);
  return done(slug, `Import terminé : ${parts.join(", ")}.`);
}

/* ------------------------------ Membres ---------------------------- */

const ROLES: Role[] = ["membre", "admin"];

export async function inviteMember(slug: string, email: string, role: Role): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  if (!isEmail(email)) return fail("Adresse e-mail invalide.");
  if (!ROLES.includes(role)) return fail("Rôle inconnu.");
  const { data, error } = await ctx.supabase.rpc("invite_member", {
    target_school: ctx.school.id,
    target_email: email.trim().toLowerCase(),
    target_role: role,
  });
  if (error) return fail(error.message);
  return done(
    slug,
    data === "membre_ajoute"
      ? `${email} a déjà un compte : accès ajouté.`
      : `Invitation enregistrée : ${email} rejoindra l’école à sa première connexion.`,
  );
}

export async function updateMemberRole(slug: string, userId: string, role: Role): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  if (!ROLES.includes(role)) return fail("Rôle inconnu.");
  const { error } = await ctx.supabase
    .from("memberships")
    .update({ role })
    .eq("user_id", userId)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, role === "admin" ? "Droits d’administration accordés." : "Rôle changé en membre.");
}

export async function removeMember(slug: string, userId: string): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const { error } = await ctx.supabase
    .from("memberships")
    .delete()
    .eq("user_id", userId)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, "Accès retiré.");
}

export async function cancelInvitation(slug: string, email: string): Promise<ActionResult> {
  const ctx = await requireAdmin(slug);
  if (ctx.error) return ctx.error;
  const { error } = await ctx.supabase
    .from("invitations")
    .delete()
    .eq("email", email)
    .eq("school_id", ctx.school.id);
  if (error) return fail(error.message);
  return done(slug, "Invitation annulée.");
}
