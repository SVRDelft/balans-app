import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lock, Pencil, Plus, RefreshCcw, Undo2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { formatteerDatum, formatteerTijdstempel } from "@/lib/datum";
import { haalKluis, kluisOpenTot } from "@/lib/kluis/kluis";
import { sleutelstatus } from "@/lib/kluis/versleutelen";

import { KopieerKnop } from "../knoppen";
import { sluitKluis, zetKluisversieTerug } from "./acties";
import { KluisUit } from "./kluis-uit";
import { Aftellen, Geheimveld, Openformulier } from "./onderdelen";

export const metadata: Metadata = { title: "Kluis" };

export default async function Kluis() {
  const sessie = await vereisBestuur();
  const kop = (
    <Paginakop
      titel="Kluis"
      beschrijving="De inloggegevens van de SVR-accounts, versleuteld. Alleen voor het bestuur; elke keer dat iemand een wachtwoord toont of kopieert, staat in het auditlog."
    />
  );
  if (sleutelstatus() !== "ok") {
    return (
      <>
        {kop}
        <KluisUit />
      </>
    );
  }

  const openTot = await kluisOpenTot(sessie.gebruikerId);
  if (!openTot) {
    return (
      <>
        {kop}
        <Card className="max-w-xl">
          <CardContent className="space-y-4 pt-5">
            <p className="flex items-center gap-2 font-medium">
              <Lock className="size-4 text-[#0A2A5E]" aria-hidden />
              De kluis is dicht.
            </p>
            <p className="text-sm text-muted-foreground">
              Vul ter controle opnieuw je eigen wachtwoord in. Zo kan niemand de kluis openen op een laptop die nog
              ingelogd openstaat.
            </p>
            <Openformulier />
          </CardContent>
        </Card>
      </>
    );
  }

  const items = await haalKluis();
  // Verwijderde items: alleen titel en datum, om terug te kunnen zetten.
  const verwijderd = (
    await db.kluisversie.findMany({
      where: { reden: "verwijderd" },
      select: { id: true, kluisitemId: true, titel: true, vervangenOp: true, vervangenDoor: true },
      orderBy: { vervangenOp: "desc" },
      take: 20,
    })
  ).filter((versie) => !items.some((item) => item.id === versie.kluisitemId));

  return (
    <>
      <Paginakop
        titel="Kluis"
        beschrijving={
          <>
            Open nog <Aftellen tot={openTot} />. Wachtwoorden zijn verborgen; na Tonen verdwijnen ze na 30 seconden.
          </>
        }
        acties={
          <>
            <Button asChild>
              <Link href="/koople/kluis/nieuw">
                <Plus />
                Toevoegen
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/koople/kluis/wissel">
                <RefreshCcw />
                Wissel
              </Link>
            </Button>
            <form action={sluitKluis}>
              <Button type="submit" variant="outline">
                <Lock />
                Sluiten
              </Button>
            </form>
          </>
        }
      />
      {items.length === 0 ? (
        <Leeg titel="De kluis is nog leeg">Voeg de inloggegevens van de SVR-accounts toe met Toevoegen.</Leeg>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} id={item.id} className="scroll-mt-4 rounded-xl target:ring-3 target:ring-[#F6C400]">
              <Card className="h-full">
                <CardContent className="space-y-3 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-[#0A2A5E]">{item.titel}</h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        {item.account ? (
                          <Link href={item.account.href} className="underline underline-offset-2">
                            Account: {item.account.titel}
                          </Link>
                        ) : (
                          <span>Niet gekoppeld aan een accountpagina</span>
                        )}
                        <Badge variant={item.gewisseld ? "goed" : "waarschuwing"}>
                          {item.gewisseld ? "gewisseld" : "nog wisselen"}
                        </Badge>
                      </p>
                    </div>
                    <Link
                      href={`/koople/kluis/${item.id}`}
                      aria-label={`${item.titel} bewerken`}
                      title="Bewerken"
                      className="-m-2 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Link>
                  </div>
                  <dl className="space-y-2 text-sm">
                    {item.url ? (
                      <div className="grid grid-cols-[7rem_1fr] gap-2">
                        <dt className="text-muted-foreground">Website</dt>
                        <dd className="min-w-0">
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-2 [overflow-wrap:anywhere]">
                            {item.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                            <ExternalLink className="size-3" aria-hidden />
                          </a>
                        </dd>
                      </div>
                    ) : null}
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <dt className="text-muted-foreground">Gebruikersnaam</dt>
                      <dd className="min-w-0">
                        {item.gebruikersnaam ? (
                          <span className="inline-flex flex-wrap items-center gap-1">
                            <span className="font-mono [overflow-wrap:anywhere]">{item.gebruikersnaam}</span>
                            <KopieerKnop tekst={item.gebruikersnaam} label="Gebruikersnaam" />
                          </span>
                        ) : (
                          <span className="text-muted-foreground">niet ingevuld</span>
                        )}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <dt className="text-muted-foreground">Wachtwoord</dt>
                      <dd className="min-w-0">
                        {item.heeftWachtwoord ? (
                          <Geheimveld id={item.id} veld="wachtwoord" label={`Wachtwoord van ${item.titel}`} />
                        ) : (
                          <span className="text-muted-foreground">niet ingevuld</span>
                        )}
                      </dd>
                    </div>
                    {item.heeftNotitie ? (
                      <div className="grid grid-cols-[7rem_1fr] gap-2">
                        <dt className="text-muted-foreground">Notitie</dt>
                        <dd className="min-w-0">
                          <Geheimveld id={item.id} veld="notitie" label={`Notitie bij ${item.titel}`} />
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <p className="text-xs text-muted-foreground">
                    Bijgewerkt op {formatteerDatum(item.bijgewerktOp)}
                    {item.bijgewerktDoor ? ` door ${item.bijgewerktDoor}` : ""}
                    {item.gewisseldOp ? ` · wachtwoord veranderd op ${formatteerDatum(item.gewisseldOp)}` : ""}
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {verwijderd.length > 0 ? (
        <details className="mt-8 rounded-xl border border-border bg-card px-5 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Verwijderd ({verwijderd.length})</summary>
          <ul className="mt-2 divide-y divide-border">
            {verwijderd.map((versie) => (
              <li key={versie.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {versie.titel}{" "}
                  <span className="text-xs text-muted-foreground">
                    verwijderd op {formatteerTijdstempel(versie.vervangenOp)} door {versie.vervangenDoor}
                  </span>
                </span>
                <BevestigKnop actie={zetKluisversieTerug} vraag={`"${versie.titel}" terugzetten in de kluis?`} velden={{ id: versie.id }} size="sm">
                  <Undo2 />
                  Terugzetten
                </BevestigKnop>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
