import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Student } from "@/lib/data/types";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export function RecentList({
  students,
  colorOf,
}: {
  students: Student[];
  colorOf: (id: string) => string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ajoutés récemment</CardTitle>
        <CardDescription>Les derniers élèves inscrits dans le réseau.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {students.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
              <StudentAvatar firstName={s.firstName} lastName={s.lastName} color={colorOf(s.id)} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm">
                {s.firstName} <span className="font-medium">{s.lastName}</span>
              </span>
              <Badge variant="secondary">Promo {s.promo}</Badge>
              <span className="hidden w-24 text-right text-xs text-muted-foreground sm:block">
                {dateFormat.format(new Date(s.createdAt))}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
