import type { Metadata } from "next";
import { Download, Undo2, Wand2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Melding } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { formatteerTijdstempel } from "@/lib/datum";
import { zetKennisbankOm } from "@/lib/kennisbank/omzetten-db";
import { soortVan } from "@/lib/kennisbank/soorten";

import { zetOmNaarKoople, zetTerug } from "../acties";
import { Importformulier } from "./importformulier";

export const metadata: Metadata = { title: "Beheer" };

export default async function Kooplebeheer({ searchParams }: PageProps<"/koople/beheer">) {
  const sessie = await vereisBestuur();
  const { omgezet, van } = await searchParams;
  const [versies, droog] = await Promise.all([
    db.kennisversie.findMany({
      select: { id: true, titel: true, doel: true, reden: true, vervangenOp: true, vervangenDoor: true },
      orderBy: { vervangenOp: "desc" },
      take: 100,
    }),
    // Droge run: laat zien wat het omzetten zou doen, zonder iets op te slaan.
    zetKennisbankOm(db, sessie.naam, { schrijf: false }),
  ]);
  const verloren = droog.plan.filter((stap) => stap.verloren.length > 0);

  return (
    <>
      <Paginakop
        titel="Beheer van Koople"
        beschrijving="Een vergissing terugdraaien, alles downloaden, of een bestand inlezen."
      />
      {typeof omgezet === "string" ? (
        <Melding toon="goed" className="mb-5">
          {omgezet === "0"
            ? "Er was niets meer om te zetten."
            : `Klaar: ${omgezet} van ${typeof van === "string" ? van : "alle"} pagina's omgezet. Elke vorige versie staat in de geschiedenis, met reden migratie Koople.`}
        </Melding>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {droog.plan.length > 0 ? (
          <Card className="border-[#F6C400] lg:col-span-2">
            <CardHeader>
              <CardTitle>Omzetten naar Koople</CardTitle>
              <CardDescription>
                {droog.plan.length} van {droog.totaal} pagina&apos;s staan nog in de vorm van de oude kennisbank. Omzetten
                zet notities en uitleg in Over, telefoonnummers in de telefoonvelden, maakt van bestaande namen links
                en geeft elke pagina een eigen adres. Er gaat niets weg: wat nergens past, komt onderaan in Over, en
                van elke pagina blijft de vorige versie in de geschiedenis (reden: migratie Koople).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {verloren.length > 0 ? (
                <p role="alert" className="text-sm text-destructive">
                  Let op: bij {verloren.length} pagina&apos;s vindt de controle niet alle woorden terug. Kijk die na
                  voordat je omzet: {verloren.map((stap) => stap.titel).join(", ")}.
                </p>
              ) : (
                <p className="text-sm text-success">Controle: alle woorden van de oude velden staan er daarna nog.</p>
              )}
              <details className="rounded-lg border border-border px-4 py-2 text-sm">
                <summary className="cursor-pointer font-medium">Droge run: wat er per pagina verandert</summary>
                <ul className="mt-2 max-h-96 divide-y divide-border overflow-y-auto">
                  {droog.plan.map((stap) => (
                    <li key={stap.id} className="py-1.5">
                      <span className="font-medium">{stap.titel}</span>{" "}
                      <span className="text-xs text-muted-foreground">({soortVan(stap.soort)?.enkelvoud})</span>
                      <span className="block text-xs text-muted-foreground">{stap.wijzigingen.join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              </details>
              <BevestigKnop
                actie={zetOmNaarKoople}
                vraag={`${droog.plan.length} pagina's omzetten naar Koople? Elke vorige versie blijft in de geschiedenis.`}
                velden={{}}
                variant="default"
              >
                <Wand2 />
                Omzetten
              </BevestigKnop>
            </CardContent>
          </Card>
        ) : null}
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
              Voegt documenten en pagina&apos;s toe uit een JSON-bestand, ook een bestand uit de oude kennisbank. Wat er al staat, blijft ongemoeid.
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
              Heel Koople in één bestand, zonder de kluis. Zit ook in de volledige back-up bij Overdracht.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <a href="/api/koople/export">
                <Download />
                Koople downloaden
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
