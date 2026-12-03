import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Trash2, Undo2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { formatteerTijdstempel } from "@/lib/datum";
import { haalAccountkeuzes, haalKluis, kluisOpenTot } from "@/lib/kluis/kluis";
import { maakSterkWachtwoord, sleutelstatus } from "@/lib/kluis/versleutelen";

import { verwijderKluisitem, zetKluisversieTerug } from "../acties";
import { Kluisformulier } from "../formulier";
import { KluisUit } from "../kluis-uit";

export const metadata: Metadata = { title: "Kluis bewerken" };

export default async function KluisitemBewerken({ params }: PageProps<"/koople/kluis/[id]">) {
  const sessie = await vereisBestuur();
  if (sleutelstatus() !== "ok") return <KluisUit />;
  if (!(await kluisOpenTot(sessie.gebruikerId))) redirect("/koople/kluis");
  const { id } = await params;
  const [items, accounts, versies] = await Promise.all([
    haalKluis(),
    haalAccountkeuzes(),
    // Alleen wanneer en door wie; de inhoud van een versie blijft versleuteld.
    db.kluisversie.findMany({
      where: { kluisitemId: id },
      select: { id: true, titel: true, reden: true, vervangenOp: true, vervangenDoor: true },
      orderBy: { vervangenOp: "desc" },
      take: 50,
    }),
  ]);
  const item = items.find((rij) => rij.id === id);
  if (!item) notFound();

  return (
    <>
      <Paginakop
        titel={`${item.titel} bewerken`}
        acties={
          <BevestigKnop
            actie={verwijderKluisitem}
            vraag={`"${item.titel}" uit de kluis verwijderen? Je kunt het terugzetten zolang je de versie hieronder ziet.`}
            velden={{ id: item.id }}
          >
            <Trash2 />
            Verwijderen
          </BevestigKnop>
        }
      />
      <Kluisformulier
        item={{
          id: item.id,
          titel: item.titel,
          url: item.url,
          gebruikersnaam: item.gebruikersnaam,
          accountId: item.accountId,
          heeftNotitie: item.heeftNotitie,
          versie: item.versie,
        }}
        accounts={accounts}
        voorstel={maakSterkWachtwoord()}
      />
      <Card className="mt-6 max-w-2xl">
        <CardHeader>
          <CardTitle>Eerdere versies</CardTitle>
          <CardDescription>Versleuteld bewaard. Terugzetten zet ook het oude wachtwoord terug.</CardDescription>
        </CardHeader>
        <CardContent>
          {versies.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nog geen eerdere versie.</p>
          ) : (
            <ul className="divide-y divide-border">
              {versies.map((versie) => (
                <li key={versie.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <Badge variant="neutraal">{versie.reden}</Badge> {formatteerTijdstempel(versie.vervangenOp)} door{" "}
                    {versie.vervangenDoor}
                  </span>
                  <BevestigKnop
                    actie={zetKluisversieTerug}
                    vraag={`De versie van vóór ${formatteerTijdstempel(versie.vervangenOp)} terugzetten?`}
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
    </>
  );
}
