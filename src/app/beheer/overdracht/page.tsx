import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheet, FileText, Download } from "lucide-react";

import { Kerngetal, Paginakop } from "@/components/paginakop";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Melding } from "@/components/ui/melding";
import { vereisBoekjaarContext } from "@/lib/boekjaar";
import { formatteerDatum, vandaag } from "@/lib/datum";
import { db } from "@/lib/db";
import { BACKUP_DAGEN } from "@/lib/signalen";
import { formatteerEuro } from "@/lib/geld";
import { haalBoekjaarCijfers } from "@/lib/rapportage";

export const metadata: Metadata = { title: "Overdracht" };

export default async function OverdrachtPagina() {
  const { boekjaar } = await vereisBoekjaarContext();
  const [cijfers, instellingen] = await Promise.all([
    haalBoekjaarCijfers(boekjaar.id),
    db.instellingen.findUnique({
      where: { id: "svr" },
      select: { laatsteBackupOp: true, laatsteBackupDoor: true },
    }),
  ]);
  const laatsteBackup = instellingen?.laatsteBackupOp ?? null;
  const backupDagen = laatsteBackup
    ? Math.floor((vandaag().getTime() - laatsteBackup.getTime()) / 86_400_000)
    : null;

  const scheveEvenementen = cijfers.evenementen.filter(
    (evenement) => !evenement.afstemming.klopt,
  );
  const bankVerschil = cijfers.balans.bankverschilCenten;

  const punten: string[] = [];
  if (cijfers.conceptFacturen > 0) {
    punten.push(
      `${cijfers.conceptFacturen} ${cijfers.conceptFacturen === 1 ? "factuur staat" : "facturen staan"} nog op concept en tellen niet mee in de cijfers.`,
    );
  }
  if (cijfers.openstaandeFacturen.length > 0) {
    punten.push(
      `${cijfers.openstaandeFacturen.length} facturen staan nog open, samen ${formatteerEuro(cijfers.ouderdom.totaal)}.`,
    );
  }
  if (cijfers.eerdereOpenstaandeFacturen.length > 0) {
    punten.push(
      `${cijfers.eerdereOpenstaandeFacturen.length} facturen uit eerdere boekjaren staan nog open; dat geld komt in dit jaar binnen.`,
    );
  }
  if (cijfers.rekeningcourant.nettoCenten !== 0) {
    punten.push(
      `Op de rekening-courant staat nog ${formatteerEuro(cijfers.rekeningcourant.teVorderenCenten)} te vorderen van personen en ${formatteerEuro(cijfers.rekeningcourant.teBetalenCenten)} terug te betalen. Verreken dat voor de overdracht.`,
    );
  }
  if (cijfers.openstaandeUitgaven.length > 0) {
    punten.push(
      `${cijfers.openstaandeUitgaven.length} uitgaven zijn nog niet betaald, samen ${formatteerEuro(cijfers.balans.crediteurenCenten)}.`,
    );
  }
  for (const evenement of scheveEvenementen) {
    punten.push(
      `Bij ${evenement.naam} is het verschil ${formatteerEuro(evenement.afstemming.resultaatCenten)}; op een omslagpost hoort dat nul te zijn.`,
    );
  }
  if (bankVerschil === null) {
    punten.push(
      "Er is nog geen banksaldo ingevoerd, dus de belangrijkste controle kan niet gedaan worden.",
    );
  } else if (bankVerschil !== 0) {
    punten.push(
      `Het ingevoerde banksaldo wijkt ${formatteerEuro(bankVerschil)} af van de administratie.`,
    );
  }

  return (
    <>
      <Paginakop
        titel="Overdracht"
        beschrijving={`Alles van ${boekjaar.naam} in één bestand, voor de kascommissie en het volgende bestuur.`}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kerngetal
          label="Resultaat"
          waarde={formatteerEuro(cijfers.balans.resultaatCenten)}
          toon={cijfers.balans.resultaatCenten < 0 ? "fout" : "goed"}
        />
        <Kerngetal
          label="Banksaldo administratie"
          waarde={formatteerEuro(cijfers.balans.administratiefBanksaldoCenten)}
        />
        <Kerngetal
          label="Openstaande debiteuren"
          waarde={formatteerEuro(cijfers.balans.debiteurenCenten)}
        />
        <Kerngetal
          label="Openstaande crediteuren"
          waarde={formatteerEuro(cijfers.balans.crediteurenCenten)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Downloaden</CardTitle>
            <CardDescription>
              Beide bestanden bevatten de exploitatie, de balans, het
              debiteurenoverzicht, de spullen met aantallen en waarde en de
              afstemming per evenement. Het Excel-bestand bevat daarnaast alle
              facturen en alle uitgaven.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <a href="/api/export/excel">
                <FileSpreadsheet />
                Excel downloaden
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/api/export/pdf">
                <FileText />
                PDF downloaden
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Volledige back-up</CardTitle>
            <CardDescription>
              Alles in één zip: de hele database als JSON, de bonnetjes en de
              bestanden uit het portaal. Bewaar die buiten de server van de TU
              Delft, bijvoorbeeld bij de overdracht aan het volgende bestuur.
              Wachtwoorden zitten er niet in.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className={backupDagen === null || backupDagen > BACKUP_DAGEN ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
              {laatsteBackup
                ? `Laatst gedownload op ${formatteerDatum(laatsteBackup)}${instellingen?.laatsteBackupDoor ? ` door ${instellingen.laatsteBackupDoor}` : ""} (${backupDagen === 0 ? "vandaag" : `${backupDagen} dagen geleden`}).`
                : "Nog nooit gedownload."}
              {backupDagen === null || backupDagen > BACKUP_DAGEN
                ? ` Doe het nu: ICT heeft de site al eens zonder bericht uitgezet. Het dashboard meldt het na ${BACKUP_DAGEN} dagen.`
                : ""}
            </p>
            <Button variant="outline" asChild>
              <a href="/api/export/alles">
                <Download />
                Back-up downloaden
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Controleer dit eerst</CardTitle>
            <CardDescription>
              Punten die een kascommissie waarschijnlijk zal opmerken.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {punten.length === 0 ? (
              <Melding toon="goed">
                Er zijn geen openstaande punten. De administratie is rond.
              </Melding>
            ) : (
              punten.map((punt, index) => (
                <Melding key={index} toon="waarschuwing">
                  {punt}
                </Melding>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Wat het volgende bestuur moet weten</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            De administratie loopt van {formatteerDatum(boekjaar.startDatum)}{" "}
            tot {formatteerDatum(boekjaar.eindDatum)}. Factuurnummers beginnen
            met <span className="font-mono">{boekjaar.factuurPrefix}</span> en
            lopen door; verwijderde concepten laten een gat achter en hun nummer
            wordt nooit opnieuw uitgegeven.
          </p>
          <p>
            Maak voor het volgende bestuursjaar een nieuw boekjaar aan bij{" "}
            <Link href="/beheer/boekjaren" className="underline">
              Beheer › Boekjaren
            </Link>
            , zet het beginsaldo van de bank en het eigen vermogen op de
            eindstand van dit jaar, en activeer het pas als je erin gaat werken.
            Neem vervolgens bij Spullen & voorraad de eindvoorraad over als
            beginvoorraad. Dit jaar blijft daarna gewoon te bekijken.
          </p>
          <p>
            De bonnetjes en het gekozen logo staan in de MariaDB-database, niet
            als losse bestanden op de server. De agenda&apos;s, notulen en
            documenten van het portaal staan wel als bestanden op de server
            (in <span className="font-mono">storage/portaal</span>). De volledige
            back-up hierboven neemt alles mee: de bonnetjes en portaalbestanden
            als losse bestanden, het logo in database.json.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
