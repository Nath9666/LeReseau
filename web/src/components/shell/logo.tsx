import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="LeRéseau, accueil" className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
      <span className="relative grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        {/* Trois nœuds reliés : le réseau */}
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M12 6 6.5 17M12 6l5.5 11M7 18h10" strokeLinecap="round" opacity={0.7} />
          <circle cx="12" cy="5.5" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="6" cy="18" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="18" cy="18" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="text-[17px] font-semibold tracking-tight">
        Le<span className="text-primary">Réseau</span>
      </span>
    </Link>
  );
}
