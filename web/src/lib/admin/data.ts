import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Role, Student } from "@/lib/data/types";

export interface Member {
  userId: string;
  email: string | null;
  role: Role;
  since: string;
  isSelf: boolean;
}

export interface Invitation {
  email: string;
  role: Role;
  createdAt: string;
}

export interface AdminData {
  archived: Student[];
  members: Member[];
  invitations: Invitation[];
}

const DEMO: AdminData = {
  archived: [
    { id: "demo-archived-1", firstName: "Hugo", lastName: "Lefèvre", promo: "2019", createdAt: "2024-09-01" },
  ],
  members: [
    { userId: "demo-1", email: "toi@exemple.fr", role: "admin", since: "2026-09-01", isSelf: true },
    { userId: "demo-2", email: "bde@exemple.fr", role: "admin", since: "2026-09-12", isSelf: false },
    { userId: "demo-3", email: "lea.martin@exemple.fr", role: "membre", since: "2026-10-03", isSelf: false },
  ],
  invitations: [{ email: "nouveau@exemple.fr", role: "membre", createdAt: "2026-12-01" }],
};

/** Données réservées à l'écran d'administration (lisibles par les admins via la RLS). */
export const getAdminData = cache(async (schoolId: string): Promise<AdminData> => {
  if (!isSupabaseConfigured) return DEMO;

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const [archivedRes, membersRes, invitationsRes] = await Promise.all([
    supabase
      .from("students")
      .select("id, first_name, last_name, promo, created_at")
      .eq("school_id", schoolId)
      .eq("archived", true)
      .order("last_name"),
    supabase.from("memberships").select("user_id, role, created_at").eq("school_id", schoolId).order("created_at"),
    supabase.from("invitations").select("email, role, created_at").eq("school_id", schoolId).order("created_at"),
  ]);
  for (const res of [archivedRes, membersRes, invitationsRes]) if (res.error) throw new Error(res.error.message);

  const ids = membersRes.data!.map((m) => m.user_id as string);
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, email").in("id", ids)
    : { data: [] as { id: string; email: string }[] };
  const emails = new Map((profiles ?? []).map((p) => [p.id as string, p.email as string]));

  return {
    archived: archivedRes.data!.map((s) => ({
      id: s.id,
      firstName: s.first_name,
      lastName: s.last_name,
      promo: s.promo,
      createdAt: s.created_at,
    })),
    members: membersRes.data!.map((m) => ({
      userId: m.user_id,
      email: emails.get(m.user_id) ?? null,
      role: m.role === "admin" ? "admin" : "membre",
      since: m.created_at,
      isSelf: m.user_id === claims?.claims?.sub,
    })),
    invitations: invitationsRes.data!.map((i) => ({
      email: i.email,
      role: i.role === "admin" ? "admin" : "membre",
      createdAt: i.created_at,
    })),
  };
});
