import { cn, initials } from "@/lib/utils";

/**
 * Avatar à initiales. La couleur vient de la famille de l’élève
 * (voir lib/data/families.ts), ce qui la rend stable d’une visite à l’autre.
 */
function StudentAvatar({
  firstName,
  lastName,
  color,
  size = "md",
  className,
}: {
  firstName: string;
  lastName: string;
  color?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "size-7 text-[11px]",
    md: "size-9 text-xs",
    lg: "size-12 text-sm",
    xl: "size-20 text-2xl",
  } as const;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-background",
        sizes[size],
        className,
      )}
      style={{ background: color ? readableOn(color) : "var(--primary)" }}
    >
      {initials(firstName, lastName)}
    </span>
  );
}

export { StudentAvatar };

/**
 * Assombrit une couleur de famille (oklch) pour que les initiales blanches
 * restent lisibles (contraste ≥ 4,5:1). Les points du graphe gardent la
 * couleur d'origine, plus visible sur fond sombre.
 */
function readableOn(color: string) {
  return color.replace(/^oklch\(\s*([\d.]+)/, (_, l: string) => `oklch(${Math.min(Number(l), 0.5)}`);
}
