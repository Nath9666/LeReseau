"use server";

import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string; email?: string };

/** Envoie un lien de connexion par e-mail (sans mot de passe). */
export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = String(formData.get("next") ?? "/");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error", message: "Adresse e-mail invalide.", email };
  }
  if (!isSupabaseConfigured) {
    return { status: "error", message: "Supabase n'est pas configuré (mode démo).", email };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next.startsWith("/") ? next : "/")}`,
    },
  });

  if (error) return { status: "error", message: "Impossible d'envoyer le lien. Réessaie dans un instant.", email };
  return { status: "sent", email };
}
