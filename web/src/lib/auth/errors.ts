/** Traduit les erreurs Supabase Auth les plus courantes en conseils actionnables. */
export function explainAuthError(error: { status?: number; code?: string; message: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou mot de passe incorrect. Compte créé avec un lien par e-mail ? Choisis un mot de passe avec « Mot de passe oublié ».";
    case "email_not_confirmed":
      return "Confirme d’abord ton adresse avec le lien reçu par e-mail à l’inscription.";
    case "user_already_exists":
    case "email_exists":
      return "Un compte existe déjà avec cette adresse. Connecte-toi, ou utilise « Mot de passe oublié ».";
    case "weak_password":
      return "Mot de passe trop faible : au moins 8 caractères, en évitant les mots de passe courants.";
    case "same_password":
      return "Le nouveau mot de passe doit être différent de l’ancien.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Trop de tentatives récemment. Réessaie dans quelques minutes.";
    case "signup_disabled":
      return "Les inscriptions sont désactivées dans Supabase (Authentication > Sign In / Providers > Allow new users to sign up).";
    case "email_provider_disabled":
      return "La connexion par e-mail est désactivée dans Supabase (Authentication > Sign In / Providers > Email).";
    case "email_address_not_authorized":
      return "Le serveur mail par défaut de Supabase n’envoie qu’aux membres de l’équipe du projet. Ajoute cette adresse à l’équipe ou configure un SMTP.";
    case "captcha_failed":
      return "La vérification anti-robot a échoué. Recharge la page et réessaie.";
    case "email_address_invalid":
      return "Supabase refuse cette adresse e-mail.";
    case "provider_disabled":
    case "validation_failed":
      if (/provider/i.test(error.message)) {
        return "La connexion Google n’est pas activée dans Supabase (Authentication > Sign In / Providers > Google).";
      }
  }
  if (error.status === 401 || /invalid api key/i.test(error.message)) {
    return "Clé Supabase invalide : vérifie SUPABASE_PUBLISHABLE_KEY (clé publishable ou anon du projet) sur Vercel.";
  }
  if (error.status === 404) {
    return "Adresse Supabase introuvable (404) : SUPABASE_URL doit être exactement https://<id-du-projet>.supabase.co, sans chemin à la fin.";
  }
  if (!error.status) {
    return "Supabase est injoignable : vérifie que SUPABASE_URL est bien l’URL du projet (https://xxxx.supabase.co).";
  }
  return `Une erreur est survenue (${error.code ?? error.status}). Réessaie dans un instant.`;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;
