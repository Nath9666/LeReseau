"use client";

import { CheckIcon, LinkIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          toast.success("Lien du profil copié.");
          setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Impossible de copier le lien.");
        }
      }}
    >
      {copied ? <CheckIcon /> : <LinkIcon />} Copier le lien
    </Button>
  );
}
