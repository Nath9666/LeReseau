"use client";

import { useState } from "react";
import { Turnstile } from "./turnstile";

/**
 * État du CAPTCHA Turnstile d'un formulaire. Sans clé de site, tout est
 * neutre : pas de widget, pas de jeton, bouton jamais bloqué.
 */
export function useCaptcha(siteKey: string | undefined, resetKey: unknown) {
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const widget = siteKey ? (
    <>
      <input type="hidden" name="captchaToken" value={token ?? ""} />
      <Turnstile
        siteKey={siteKey}
        resetKey={resetKey}
        onToken={(t) => {
          setToken(t);
          if (t) setFailed(false);
        }}
        onError={() => setFailed(true)}
      />
      {failed && (
        <p className="text-sm text-muted-foreground">
          La vérification anti-robot ne se charge pas. Désactive ton bloqueur de publicités pour ce site ou recharge la
          page.
        </p>
      )}
    </>
  ) : null;

  return { widget, waiting: Boolean(siteKey) && !token };
}
