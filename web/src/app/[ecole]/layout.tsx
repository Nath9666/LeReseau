import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DemoBanner } from "@/components/shell/demo-banner";
import { Sidebar, SidebarSkeleton } from "@/components/shell/sidebar";
import { Topbar, TopbarSkeleton } from "@/components/shell/topbar";
import { getSchool, getSchools, getViewer } from "@/lib/data/network";

type Params = LayoutProps<"/[ecole]">["params"];

async function SchoolSidebar({ params }: { params: Params }) {
  const { ecole } = await params;
  const [school, schools] = await Promise.all([getSchool(ecole), getSchools()]);
  if (!school) notFound();
  const viewer = await getViewer(school.id);
  return <Sidebar school={school} schools={schools} isAdmin={viewer?.role === "admin"} />;
}

async function SchoolTopbar({ params }: { params: Params }) {
  const school = await getSchool((await params).ecole);
  if (!school) notFound();
  const viewer = await getViewer(school.id);
  return <Topbar school={school} isAdmin={viewer?.role === "admin"} />;
}

export default function SchoolLayout({ children, params }: LayoutProps<"/[ecole]">) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Aller au contenu
      </a>
      <Suspense fallback={<SidebarSkeleton />}>
        <SchoolSidebar params={params} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <DemoBanner />
        <Suspense fallback={<TopbarSkeleton />}>
          <SchoolTopbar params={params} />
        </Suspense>
        <main id="contenu" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}
