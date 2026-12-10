"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangleIcon, CheckCircle2Icon, DownloadIcon, FileUpIcon, UploadIcon, UserCheckIcon, XCircleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { importStudents } from "@/lib/admin/actions";
import { CSV_TEMPLATE, parseCsv } from "@/lib/admin/csv";
import { planImport, rowsFromCsv } from "@/lib/admin/import";
import { useAction } from "./use-action";
import type { AdminStudent } from "./types";

const PREVIEW = 100;

export function ImportPanel({ ecole, students }: { ecole: string; students: AdminStudent[] }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { pending, run } = useAction();

  const parsed = useMemo(() => (text.trim() ? rowsFromCsv(parseCsv(text)) : null), [text]);
  const plan = useMemo(() => (parsed && !parsed.missing.length ? planImport(parsed.rows, students) : null), [parsed, students]);
  const issues = plan?.rows.reduce((n, r) => n + r.parrainIssues.length, 0) ?? 0;
  const existing = plan?.rows.filter((r) => r.status.kind === "existing").length ?? 0;

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + CSV_TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "modele-import-lereseau.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setText("");
    setFileName(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-1">
          <h3 className="font-medium">Importer depuis un tableur</h3>
          <p className="text-sm text-muted-foreground">
            Colonnes attendues : <code className="rounded bg-muted px-1">prenom</code>, <code className="rounded bg-muted px-1">nom</code>,{" "}
            <code className="rounded bg-muted px-1">promo</code> et, en option, <code className="rounded bg-muted px-1">parrains</code>{" "}
            (« Prénom Nom », plusieurs séparés par « | »). Les élèves déjà présents ne sont pas recréés : seuls leurs nouveaux liens sont ajoutés.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <FileUpIcon /> Choisir un fichier CSV
          </Button>
          <Button variant="ghost" onClick={downloadTemplate}>
            <DownloadIcon /> Télécharger le modèle
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Fichier CSV"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setFileName(file.name);
              setText(await file.text());
            }}
          />
          {fileName && <span className="self-center text-sm text-muted-foreground">{fileName}</span>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="csv">Ou colle le contenu ici</Label>
          <textarea
            id="csv"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setFileName(null);
            }}
            rows={6}
            spellCheck={false}
            placeholder={CSV_TEMPLATE}
            className="w-full rounded-lg border bg-transparent px-3 py-2 font-mono text-xs shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring"
          />
        </div>
      </Card>

      {parsed?.missing.length ? (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <XCircleIcon className="size-4 shrink-0" /> Colonne(s) manquante(s) dans l’en-tête : {parsed.missing.join(", ")}.
        </p>
      ) : null}

      {plan && (
        <section aria-labelledby="apercu" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 id="apercu" className="font-medium">
              Aperçu
            </h3>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={reset}>
                Effacer
              </Button>
              <Button
                disabled={pending || (plan.toCreate.length === 0 && plan.links.length === 0)}
                onClick={() => run(() => importStudents(ecole, parsed!.rows), reset)}
              >
                <UploadIcon />
                {pending ? "Import en cours…" : `Importer ${plan.toCreate.length} élève(s) et ${plan.links.length} lien(s)`}
              </Button>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Summary label="Nouveaux élèves" value={plan.toCreate.length} />
            <Summary label="Déjà présents" value={existing} />
            <Summary label="Liens à créer" value={plan.links.length} />
            <Summary label="Erreurs et alertes" value={plan.errors + issues} />
          </dl>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Ligne</th>
                  <th scope="col" className="px-4 py-2 font-medium">Élève</th>
                  <th scope="col" className="px-4 py-2 font-medium">Promo</th>
                  <th scope="col" className="px-4 py-2 font-medium">Parrains</th>
                  <th scope="col" className="px-4 py-2 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {plan.rows.slice(0, PREVIEW).map((r) => (
                  <tr key={r.line} className={r.status.kind === "error" ? "bg-destructive/5" : undefined}>
                    <td className="px-4 py-2 text-muted-foreground tabular-nums">{r.line}</td>
                    <td className="px-4 py-2 font-medium">
                      {r.firstName} {r.lastName}
                    </td>
                    <td className="px-4 py-2 tabular-nums">{r.promo}</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {r.parrains.join(", ") || "-"}
                      {r.parrainIssues.map((issue) => (
                        <span key={issue} className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
                          <AlertTriangleIcon className="size-3 shrink-0 text-warning" /> {issue}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-2">
                      <Status status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {plan.rows.length > PREVIEW && (
              <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                {plan.rows.length - PREVIEW} autres lignes non affichées seront aussi importées.
              </p>
            )}
          </Card>
        </section>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Status({ status }: { status: ReturnType<typeof planImport>["rows"][number]["status"] }) {
  if (status.kind === "new")
    return (
      <Badge variant="success">
        <CheckCircle2Icon /> Nouveau
      </Badge>
    );
  if (status.kind === "existing")
    return (
      <Badge variant="secondary">
        <UserCheckIcon /> Déjà présent
      </Badge>
    );
  return (
    <span className="flex items-center gap-1 text-xs text-destructive">
      <XCircleIcon className="size-3 shrink-0" /> {status.message}
    </span>
  );
}
