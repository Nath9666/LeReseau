import Link from "next/link";
import type { TreeNode } from "@/lib/data/lineage";
import type { Student } from "@/lib/data/types";
import { StudentAvatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function Chip({
  student,
  ecole,
  color,
  current,
}: {
  student: Student;
  ecole: string;
  color: string;
  current?: boolean;
}) {
  const content = (
    <>
      <StudentAvatar firstName={student.firstName} lastName={student.lastName} color={color} size="sm" className="ring-0" />
      <span className="truncate">
        {student.firstName} <span className="font-medium">{student.lastName}</span>
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">{student.promo}</span>
    </>
  );
  const cls =
    "inline-flex max-w-full items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-sm shadow-xs";
  if (current) {
    return (
      <span aria-current="page" className={cn(cls, "border-primary ring-2 ring-primary/20")}>
        {content}
      </span>
    );
  }
  return (
    <Link
      href={`/${ecole}/eleve/${student.id}`}
      className={cn(cls, "outline-none transition hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring")}
    >
      {content}
    </Link>
  );
}

/** Lignée ascendante : du plus ancien ancêtre jusqu'à l'élève. */
export function AncestorChain({
  levels,
  student,
  ecole,
  color,
}: {
  levels: Student[][];
  student: Student;
  ecole: string;
  color: string;
}) {
  const rows = [...levels].reverse();
  return (
    <ol className="flex flex-col items-start">
      {rows.map((level, i) => (
        <li key={i} className="flex flex-col items-start">
          <div className="flex flex-wrap gap-2">
            {level.map((s) => (
              <Chip key={s.id} student={s} ecole={ecole} color={color} />
            ))}
          </div>
          <span aria-hidden className="ml-4 h-4 w-px bg-border" />
        </li>
      ))}
      <li>
        <Chip student={student} ecole={ecole} color={color} current />
      </li>
    </ol>
  );
}

/** Arbre des descendants, avec des traits de rattachement. */
export function DescendantTree({ nodes, ecole, color }: { nodes: TreeNode[]; ecole: string; color: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {nodes.map((n) => (
        <li key={n.student.id} className="relative pl-6">
          <span aria-hidden className="absolute top-0 left-2 h-4 w-3 rounded-bl-md border-b border-l" />
          <Chip student={n.student} ecole={ecole} color={color} />
          {n.children.length > 0 && (
            <div className="relative mt-2 before:absolute before:top-0 before:bottom-4 before:left-2 before:w-px before:bg-border">
              <DescendantTree nodes={n.children} ecole={ecole} color={color} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
