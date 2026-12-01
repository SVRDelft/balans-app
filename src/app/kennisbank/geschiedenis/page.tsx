import type { Metadata } from "next";
import { Download, Undo2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { formatteerTijdstempel } from "@/lib/datum";

import { zetTerug } from "../acties";
import { Importformulier } from "./importformulier";

export const metadata: Metadata = { title: "Beheer" };

export default async function Kennisbankbeheer() {
  await vereisBestuur();
  const versies = await db.kennisversie.findMany({
    select: { id: true, titel: true, doel: true, reden: true, vervangenOp: true, vervangenDoor: true },
    orderBy: { vervangenOp: "desc" },
    take: 100,
  });

  return (
    <>
      <Paginakop
        titel="Beheer van de kennisbank"
        beschrijving="Een vergissing terugdraaien, alles downloaden, of een bestand inlezen."
      />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Geschiedenis</CardTitle>
            <CardDescription>
              Van elke wijziging en verwijdering blijft de vorige versie bewaard. De laatste 100 staan hier.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {versies.length === 0 ? (
              <p className="text-sm text-muted-foreground">Er is nog niets gewijzigd.</p>
            ) : (
              <ul className="divide-y divide-border">
                {versies.map((versie) => (
                  <li key={versie.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {versie.titel}
                        <Badge variant={versie.reden === "verwijderd" ? "fout" : "neutraal"}>{versie.reden}</Badge>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatteerTijdstempel(versie.vervangenOp)} door {versie.vervangenDoor}
                      </p>
                    </div>
                    <BevestigKnop
                      actie={zetTerug}
                      vraag={`"${versie.titel}" terugzetten zoals het was vóór ${formatteerTijdstempel(versie.vervangenOp)}?`}
                      velden={{ id: versie.id }}
                      size="sm"
                    >
                      <Undo2 />
                      Terugzetten
                    </BevestigKnop>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Inlezen</CardTitle>
            <CardDescription>
              Voegt documenten en kaartjes toe uit een JSON-bestand. Wat er al staat, blijft ongemoeid.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Importformulier />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Downloaden</CardTitle>
            <CardDescription>
              De hele kennisbank in één bestand. Zit ook in de volledige back-up bij Overdracht.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <a href="/api/kennisbank/export">
                <Download />
                Kennisbank downloaden
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
