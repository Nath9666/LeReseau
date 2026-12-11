import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

/**
 * Démarre la connexion Google : Supabase renvoie l'adresse de Google,
 * et on y redirige. Le retour se fait sur /auth/confirm (échange du code).
 * Un lien GET plutôt qu'un formulaire : la CSP « form-action 'self' »
 * bloquerait la redirection vers Google après l'envoi d'un formulaire.
 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  if (!isSupabaseConfigured) return NextResponse.redirect(new URL("/connexion?erreur=demo", origin));

  const callback = new URL("/auth/confirm", origin);
  callback.searchParams.set("next", safeNextPath(searchParams.get("next")));
  callback.searchParams.set("source", "google");
  // École choisie sur la page d'inscription : rejointe au retour.
  const ecole = searchParams.get("ecole");
  if (ecole && /^[a-z0-9-]{1,64}$/.test(ecole)) callback.searchParams.set("ecole", ecole);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callback.toString(),
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[auth/google] signInWithOAuth", error?.code, error?.message);
    return NextResponse.redirect(new URL("/connexion?erreur=google", origin));
  }
  return NextResponse.redirect(data.url);
}
