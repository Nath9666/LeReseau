import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

/**
 * Point d'arrivée des liens envoyés par e-mail (confirmation d'inscription,
 * lien magique, mot de passe oublié) et du retour de Google.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fromGoogle = searchParams.get("source") === "google";
  // N'accepte que des chemins internes pour éviter les redirections ouvertes.
  let next = safeNextPath(searchParams.get("next"));
  if (type === "recovery") next = "/mot-de-passe/nouveau";

  // Erreur renvoyée directement par Supabase ou Google (lien expiré, accès refusé…).
  if (searchParams.get("error")) {
    console.error("[auth/confirm] erreur fournisseur", searchParams.get("error"), searchParams.get("error_description"));
    return NextResponse.redirect(new URL(`/connexion?erreur=${fromGoogle ? "google" : "lien"}`, origin));
  }

  const supabase = await createClient();
  let reason: "lien" | "navigateur" | "google" | null = fromGoogle ? "google" : "lien";
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("[auth/confirm] exchangeCodeForSession", error.code, error.message);
    // Le code ne fonctionne que dans le navigateur qui a demandé le lien.
    reason = !error
      ? null
      : /code verifier|code_verifier/i.test(`${error.code} ${error.message}`)
        ? "navigateur"
        : reason;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) console.error("[auth/confirm] verifyOtp", error.code, error.message);
    reason = error ? "lien" : null;
  }

  if (reason) return NextResponse.redirect(new URL(`/connexion?erreur=${reason}`, origin));

  // Inscription via Google : le compte rejoint l'école choisie.
  const ecole = searchParams.get("ecole");
  if (ecole) {
    const { error } = await supabase.rpc("join_school", { school_slug: ecole });
    if (error) console.error("[auth/confirm] join_school", error.code, error.message);
    else if (next === "/") next = `/${ecole}`;
  }

  return NextResponse.redirect(new URL(next, origin));
}
