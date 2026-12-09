import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StudentRow } from "@/components/student/student-row";
import type { Student } from "@/lib/data/types";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export function RecentList({
  students,
  ecole,
  colorOf,
}: {
  students: Student[];
  ecole: string;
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
            <li key={s.id}>
              <StudentRow
                student={s}
                ecole={ecole}
                color={colorOf(s.id)}
                hint={
                  <span className="hidden w-24 text-right text-xs text-muted-foreground sm:block">
                    {dateFormat.format(new Date(s.createdAt))}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
