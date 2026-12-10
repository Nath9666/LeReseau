/**
 * Ne garde qu'un chemin interne à l'application (ex. « /mon-ecole »).
 * Refuse tout ce qu'un navigateur pourrait interpréter comme un autre site :
 * « //site.com », « /\site.com » (le « \ » devient « / »), « https://… »,
 * caractères de contrôle. Sert à éviter les redirections ouvertes.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return "/";
  try {
    const url = new URL(value, "http://interne.invalid");
    if (url.host !== "interne.invalid") return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
