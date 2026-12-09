import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

/** En-tête léger pour les pages hors école (choix d'école, design system). */
export function SimpleHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <Logo />
      <div className="flex-1" />
      {children}
      <ThemeToggle />
    </header>
  );
}
