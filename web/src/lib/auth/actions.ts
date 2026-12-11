"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";
import { EMAIL_RE, MIN_PASSWORD, explainAuthError } from "./errors";

export type AuthState = {
  status: "idle" | "sent" | "error";
  message?: string;
  email?: string;
  /** Champ concerné par l'erreur, pour aria-invalid. */
  field?: "email" | "password" | "ecole" | "confirm";
};

const DEMO: AuthState = { status: "error", message: "Supabase n'est pas configuré (mode démo)." };

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "");
const captcha = (formData: FormData) => field(formData, "captchaToken") || undefined;

async function origin() {
  return (await headers()).get("origin") ?? "";
}

/** Connexion par e-mail et mot de passe. */
export async function signInWithPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = field(formData, "email").trim().toLowerCase();
  const password = field(formData, "password");
  const next = safeNextPath(formData.get("next"));

  if (!EMAIL_RE.test(email)) return { status: "error", message: "Adresse e-mail invalide.", email, field: "email" };
  if (!password) return { status: "error", message: "Saisis ton mot de passe.", email, field: "password" };
  if (!isSupabaseConfigured) return { ...DEMO, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: captcha(formData) },
  });
  if (error) {
    console.error("[connexion] signInWithPassword", error.status, error.code, error.message);
    return { status: "error", message: explainAuthError(error), email, field: "password" };
  }
  redirect(next);
}

/** Inscription : crée le compte, membre de l'école choisie. */
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = field(formData, "email").trim().toLowerCase();
  const password = field(formData, "password");
  const confirm = field(formData, "confirm");
  const ecole = field(formData, "ecole");

  if (!ecole) return { status: "error", message: "Choisis ton école.", email, field: "ecole" };
  if (!EMAIL_RE.test(email)) return { status: "error", message: "Adresse e-mail invalide.", email, field: "email" };
  if (password.length < MIN_PASSWORD) {
    return { status: "error", message: `Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`, email, field: "password" };
  }
  if (password !== confirm) {
    return { status: "error", message: "Les deux mots de passe ne correspondent pas.", email, field: "confirm" };
  }
  if (!isSupabaseConfigured) return { ...DEMO, email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      captchaToken: captcha(formData),
      // Lue par le trigger handle_new_user, qui ajoute le compte à l'école.
      data: { ecole },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/`,
    },
  });
  if (error) {
    console.error("[inscription] signUp", error.status, error.code, error.message);
    return { status: "error", message: explainAuthError(error), email };
  }
  // Confirmation d'e-mail désactivée dans Supabase : la session est déjà ouverte.
  if (data.session) redirect("/");
  return { status: "sent", email };
}

/** Envoie un lien pour choisir un nouveau mot de passe. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = field(formData, "email").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { status: "error", message: "Adresse e-mail invalide.", email, field: "email" };
  if (!isSupabaseConfigured) return { ...DEMO, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    captchaToken: captcha(formData),
    redirectTo: `${await origin()}/auth/confirm?next=/mot-de-passe/nouveau`,
  });
  if (error) {
    console.error("[mot-de-passe] resetPasswordForEmail", error.status, error.code, error.message);
    return { status: "error", message: explainAuthError(error), email };
  }
  return { status: "sent", email };
}

/** Définit le mot de passe du compte connecté (après le lien reçu par e-mail). */
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = field(formData, "password");
  const confirm = field(formData, "confirm");
  if (password.length < MIN_PASSWORD) {
    return { status: "error", message: `Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`, field: "password" };
  }
  if (password !== confirm) {
    return { status: "error", message: "Les deux mots de passe ne correspondent pas.", field: "confirm" };
  }
  if (!isSupabaseConfigured) return DEMO;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[mot-de-passe] updateUser", error.status, error.code, error.message);
    return { status: "error", message: explainAuthError(error), field: "password" };
  }
  redirect("/");
}

/** Rejoint une école depuis l'accueil (compte sans école, ex. créé via Google). */
export async function joinSchool(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const ecole = field(formData, "ecole");
  if (!ecole) return { status: "error", message: "Choisis ton école.", field: "ecole" };
  if (!isSupabaseConfigured) return DEMO;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_school", { school_slug: ecole });
  if (error) {
    console.error("[accueil] join_school", error.code, error.message);
    return { status: "error", message: "Impossible de rejoindre cette école. Réessaie dans un instant." };
  }
  if (data === "ecole_inconnue") return { status: "error", message: "École introuvable.", field: "ecole" };
  revalidatePath("/", "layout");
  redirect(`/${ecole}`);
}
