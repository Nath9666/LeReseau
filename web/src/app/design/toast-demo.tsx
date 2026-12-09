"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast.success("Lien de parrainage ajouté.")}>Succès</Button>
      <Button variant="outline" onClick={() => toast.error("Cette relation existe déjà.")}>Erreur</Button>
      <Button
        variant="outline"
        onClick={() =>
          toast("Élève archivé.", { action: { label: "Annuler", onClick: () => toast.success("Archivage annulé.") } })
        }
      >
        Avec annulation
      </Button>
    </div>
  );
}
