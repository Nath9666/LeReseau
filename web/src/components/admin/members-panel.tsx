"use client";

import { useState } from "react";
import { MailIcon, ShieldIcon, UserMinusIcon, UserPlusIcon, XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cancelInvitation, inviteMember, removeMember, updateMemberRole } from "@/lib/admin/actions";
import type { Invitation, Member } from "@/lib/admin/data";
import type { Role } from "@/lib/data/types";
import { selectClass, useAction } from "./use-action";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export function MembersPanel({ ecole, members, invitations }: { ecole: string; members: Member[]; invitations: Invitation[] }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("membre");
  const { pending, run } = useAction();
  const admins = members.filter((m) => m.role === "admin").length;

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-4 sm:p-5">
        <form
          className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => inviteMember(ecole, email, role), () => setEmail(""));
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="invite-email">Inviter par e-mail</Label>
            <Input id="invite-email" type="email" required placeholder="prenom.nom@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="invite-role">Rôle</Label>
            <select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={selectClass}>
              <option value="membre">Membre (lecture)</option>
              <option value="admin">Administrateur</option>
            </select>
          </div>
          <Button type="submit" disabled={pending}>
            <UserPlusIcon /> Inviter
          </Button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">
          La personne se connecte avec ce même e-mail via le lien magique de la page de connexion. Si elle a déjà un compte, l’accès est ajouté tout de suite.
        </p>
      </Card>

      <section aria-labelledby="membres" className="flex flex-col gap-2">
        <h3 id="membres" className="text-sm font-medium">
          Membres <span className="text-muted-foreground">({members.length})</span>
        </h3>
        <Card className="gap-0 p-0">
          <ul className="divide-y">
            {members.map((m) => {
              const lastAdmin = m.role === "admin" && admins <= 1;
              const label = m.email ?? "Compte sans e-mail";
              return (
                <li key={m.userId} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-2 font-medium">
                      <span className="truncate">{label}</span>
                      {m.isSelf && <Badge variant="outline" className="shrink-0">Toi</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">Depuis le {dateFmt.format(new Date(m.since))}</p>
                  </div>
                  <select
                    aria-label={`Rôle de ${label}`}
                    value={m.role}
                    disabled={pending || lastAdmin}
                    title={lastAdmin ? "L’école doit garder au moins un administrateur." : undefined}
                    onChange={(e) => run(() => updateMemberRole(ecole, m.userId, e.target.value as Role))}
                    className={selectClass}
                  >
                    <option value="membre">Membre</option>
                    <option value="admin">Administrateur</option>
                  </select>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending || lastAdmin}
                    aria-label={`Retirer l’accès de ${label}`}
                    title={lastAdmin ? "L’école doit garder au moins un administrateur." : "Retirer l’accès"}
                    onClick={() => run(() => removeMember(ecole, m.userId))}
                  >
                    <UserMinusIcon />
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <section aria-labelledby="invitations" className="flex flex-col gap-2">
        <h3 id="invitations" className="text-sm font-medium">
          Invitations en attente <span className="text-muted-foreground">({invitations.length})</span>
        </h3>
        {invitations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune invitation en attente.</p>
        ) : (
          <Card className="gap-0 p-0">
            <ul className="divide-y">
              {invitations.map((i) => (
                <li key={i.email} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <MailIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{i.email}</span>
                  {i.role === "admin" && (
                    <Badge>
                      <ShieldIcon /> Admin
                    </Badge>
                  )}
                  <span className="hidden text-xs text-muted-foreground sm:inline">{dateFmt.format(new Date(i.createdAt))}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending}
                    aria-label={`Annuler l’invitation de ${i.email}`}
                    onClick={() => run(() => cancelInvitation(ecole, i.email))}
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
