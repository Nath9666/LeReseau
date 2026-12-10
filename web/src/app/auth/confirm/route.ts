import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Point d'arrivée du lien magique envoyé par e-mail. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/";
  // N'accepte que des chemins internes pour éviter les redirections ouvertes.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  // Erreur renvoyée directement par Supabase (lien expiré, déjà utilisé…).
  if (searchParams.get("error")) {
    return NextResponse.redirect(new URL("/connexion?erreur=lien", origin));
  }

  const supabase = await createClient();
  let reason: "lien" | "navigateur" | null = "lien";
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("[auth/confirm] exchangeCodeForSession", error.code, error.message);
    // Le code ne fonctionne que dans le navigateur qui a demandé le lien.
    reason = !error ? null : /code verifier|code_verifier/i.test(`${error.code} ${error.message}`) ? "navigateur" : "lien";
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) console.error("[auth/confirm] verifyOtp", error.code, error.message);
    reason = error ? "lien" : null;
  }

  return NextResponse.redirect(new URL(reason ? `/connexion?erreur=${reason}` : next, origin));
}
