"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createStudent, updateStudent } from "@/lib/admin/actions";
import { useAction } from "./use-action";
import type { AdminStudent } from "./types";

/** Ajout ou modification d'un élève. */
export function StudentDialog({
  ecole,
  student,
  open,
  onOpenChange,
}: {
  ecole: string;
  student: AdminStudent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* La clé remet le formulaire à zéro à chaque ouverture. */}
        {open && <StudentForm key={student?.id ?? "new"} ecole={ecole} student={student} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function StudentForm({ ecole, student, onDone }: { ecole: string; student: AdminStudent | null; onDone: () => void }) {
  const { pending, run } = useAction();
  const [form, setForm] = useState({
    firstName: student?.firstName ?? "",
    lastName: student?.lastName ?? "",
    promo: student?.promo ?? String(new Date().getFullYear()),
  });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => (student ? updateStudent(ecole, student.id, form) : createStudent(ecole, form)), onDone);
      }}
    >
      <DialogHeader>
        <DialogTitle>{student ? "Modifier l’élève" : "Ajouter un élève"}</DialogTitle>
        <DialogDescription>
          {student ? "Les liens de parrainage sont conservés." : "Tu pourras ensuite lui attribuer parrains et filleuls."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="firstName">Prénom</Label>
          <Input id="firstName" required autoFocus value={form.firstName} onChange={set("firstName")} autoComplete="off" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="lastName">Nom</Label>
          <Input id="lastName" required value={form.lastName} onChange={set("lastName")} autoComplete="off" />
        </div>
      </div>
      <div className="grid gap-2 sm:w-40">
        <Label htmlFor="promo">Promo</Label>
        <Input
          id="promo"
          required
          inputMode="numeric"
          pattern="\d{4}"
          title="Une année sur 4 chiffres, par exemple 2025"
          value={form.promo}
          onChange={set("promo")}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : student ? "Enregistrer" : "Ajouter"}
        </Button>
      </DialogFooter>
    </form>
  );
}
