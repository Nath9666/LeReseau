"use server";

import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string; email?: string };

/** Envoie un lien de connexion par e-mail (sans mot de passe). */
export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeNextPath(formData.get("next"));
  const captchaToken = String(formData.get("captchaToken") ?? "") || undefined;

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
      captchaToken,
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    // Visible dans les logs Vercel (Deployments > Logs).
    console.error("[connexion] signInWithOtp", error.status, error.code, error.message);
    return { status: "error", message: explainAuthError(error), email };
  }
  return { status: "sent", email };
}

/** Traduit les erreurs Supabase les plus courantes en conseils actionnables. */
function explainAuthError(error: { status?: number; code?: string; message: string }): string {
  switch (error.code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Trop de liens envoyés récemment (le serveur mail par défaut de Supabase est limité à quelques e-mails par heure). Réessaie plus tard ou configure un SMTP dans Supabase.";
    case "signup_disabled":
      return "Les inscriptions sont désactivées dans Supabase (Authentication > Sign In / Providers > Allow new users to sign up).";
    case "email_provider_disabled":
    case "otp_disabled":
      return "La connexion par e-mail est désactivée dans Supabase (Authentication > Sign In / Providers > Email).";
    case "email_address_not_authorized":
      return "Le serveur mail par défaut de Supabase n’envoie qu’aux membres de l’équipe du projet. Ajoute cette adresse à l’équipe ou configure un SMTP.";
    case "captcha_failed":
      return "La vérification anti-robot a échoué. Recharge la page et réessaie.";
    case "email_address_invalid":
      return "Supabase refuse cette adresse e-mail.";
  }
  if (error.status === 401 || /invalid api key/i.test(error.message)) {
    return "Clé Supabase invalide : vérifie SUPABASE_PUBLISHABLE_KEY (clé publishable ou anon du projet) sur Vercel.";
  }
  if (error.status === 404) {
    return "Adresse Supabase introuvable (404) : SUPABASE_URL doit être exactement https://<id-du-projet>.supabase.co, sans chemin à la fin (ni /rest/v1, ni /auth/v1).";
  }
  if (!error.status) {
    return "Supabase est injoignable : vérifie que SUPABASE_URL est bien l’URL du projet (https://xxxx.supabase.co), pas l’URL de la base de données.";
  }
  return `Impossible d’envoyer le lien (${error.code ?? error.status}). Réessaie dans un instant.`;
}
