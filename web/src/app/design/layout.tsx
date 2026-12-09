import { DemoBanner } from "@/components/shell/demo-banner";
import { SimpleHeader } from "@/components/shell/simple-header";

export default function DesignLayout({ children }: LayoutProps<"/design">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <SimpleHeader />
      <main id="contenu" className="flex-1">
        {children}
      </main>
    </div>
  );
}
