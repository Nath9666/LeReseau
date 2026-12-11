import { ChevronDownIcon } from "lucide-react";
import type { School } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Liste déroulante native des écoles (accessible et adaptée au mobile). */
export function SchoolSelect({
  schools,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  schools: School[];
  value: string;
  onChange: (slug: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <div className="relative">
      <select
        id="ecole"
        name="ecole"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          "h-11 w-full appearance-none rounded-lg border border-input bg-background pr-10 pl-3 text-sm shadow-xs outline-none",
          "focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive",
          !value && "text-muted-foreground",
        )}
      >
        <option value="" disabled>
          Choisis ton école
        </option>
        {schools.map((s) => (
          <option key={s.slug} value={s.slug} className="text-foreground">
            {s.name}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </div>
  );
}
