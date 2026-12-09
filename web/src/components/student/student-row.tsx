import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { StudentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Student } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Ligne cliquable menant au profil d'un élève. */
export function StudentRow({
  student,
  ecole,
  color,
  hint,
  className,
}: {
  student: Student;
  ecole: string;
  color: string;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={`/${ecole}/eleve/${student.id}`}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-muted/70 focus-visible:ring-[3px] focus-visible:ring-ring",
        className,
      )}
    >
      <StudentAvatar firstName={student.firstName} lastName={student.lastName} color={color} size="sm" />
      <span className="min-w-0 flex-1 truncate text-sm">
        {student.firstName} <span className="font-medium">{student.lastName}</span>
      </span>
      {hint}
      <Badge variant="secondary">Promo {student.promo}</Badge>
      <ChevronRightIcon className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
    </Link>
  );
}
