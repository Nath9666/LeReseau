"use client";

import { FileSpreadsheetIcon, Link2Icon, UsersIcon, KeyRoundIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminData } from "@/lib/admin/data";
import { ImportPanel } from "./import-panel";
import { LinksPanel } from "./links-panel";
import { MembersPanel } from "./members-panel";
import { StudentsPanel } from "./students-panel";
import type { AdminRelation, AdminStudent } from "./types";

export function AdminTabs({
  ecole,
  students,
  relations,
  data,
}: {
  ecole: string;
  students: AdminStudent[];
  relations: AdminRelation[];
  data: AdminData;
}) {
  return (
    <Tabs defaultValue="eleves" className="flex flex-col gap-6">
      <TabsList aria-label="Sections d’administration">
        <TabsTrigger value="eleves">
          <UsersIcon /> Élèves
        </TabsTrigger>
        <TabsTrigger value="liens">
          <Link2Icon /> Liens
        </TabsTrigger>
        <TabsTrigger value="import">
          <FileSpreadsheetIcon /> Import CSV
        </TabsTrigger>
        <TabsTrigger value="membres">
          <KeyRoundIcon /> Accès
        </TabsTrigger>
      </TabsList>
      <TabsContent value="eleves">
        <StudentsPanel ecole={ecole} students={students} archived={data.archived} />
      </TabsContent>
      <TabsContent value="liens">
        <LinksPanel ecole={ecole} students={students} relations={relations} />
      </TabsContent>
      <TabsContent value="import">
        <ImportPanel ecole={ecole} students={students} />
      </TabsContent>
      <TabsContent value="membres">
        <MembersPanel ecole={ecole} members={data.members} invitations={data.invitations} />
      </TabsContent>
    </Tabs>
  );
}
