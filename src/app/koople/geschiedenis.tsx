import Link from "next/link";
import { GitCompare, Undo2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatteerTijdstempel } from "@/lib/datum";
import { verschil, type Verschilregel } from "@/lib/kennisbank/versies";
import { cn } from "@/lib/utils";

import { zetTerug } from "./acties";

// Geschiedenis van één pagina of document: alle bewaarde versies, het verschil
// tussen twee ervan, en terugzetten.

export interface Versie {
  /** "nu" voor de huidige versie, anders het id van de Kennisversie. */
  id: string;
  op: Date;
  door: string;
  /** Wat er daarna mee gebeurde: gewijzigd, verwijderd, teruggezet, migratie Koople. */
  reden?: string;
  regels: string[];
}

/** Haalt de bewaarde versies op en zet ze om naar regels tekst. */
export async function haalVersies(
  doel: "item" | "document",
  doelId: string,
  naarRegels: (gegevens: Record<string, unknown>) => string[],
): Promise<Versie[]> {
  const rijen = await db.kennisversie.findMany({
    where: { doel, doelId },
    orderBy: { vervangenOp: "desc" },
    take: 200,
  });
  return rijen.map((rij) => {
    let gegevens: Record<string, unknown> = {};
    try {
      gegevens = JSON.parse(rij.gegevens);
    } catch {
      // Een kapotte versie tonen we leeg; terugzetten meldt het dan wel.
    }
    const op = typeof gegevens.bijgewerktOp === "string" ? new Date(gegevens.bijgewerktOp) : rij.vervangenOp;
    return {
      id: rij.id,
      op,
      door: String(gegevens.bijgewerktDoor ?? ""),
      reden: `${rij.reden} op ${formatteerTijdstempel(rij.vervangenOp)} door ${rij.vervangenDoor}`,
      regels: naarRegels(gegevens),
    };
  });
}

function Verschil({ regels }: { regels: Verschilregel[] }) {
  // Lange stukken die gelijk zijn, klappen in: alleen drie regels context.
  const zichtbaar = regels.map((regel, i) =>
    regel.soort !== "gelijk" || regels.slice(Math.max(0, i - 3), i + 4).some((r) => r.soort !== "gelijk"),
  );
  const uit: React.ReactNode[] = [];
  let overgeslagen = 0;
  regels.forEach((regel, i) => {
    if (!zichtbaar[i]) {
      overgeslagen++;
      return;
    }
    if (overgeslagen > 0) {
      uit.push(
        <li key={`o${i}`} className="px-3 py-1 text-center text-muted-foreground">
          … {overgeslagen} {overgeslagen === 1 ? "regel" : "regels"} gelijk …
        </li>,
      );
      overgeslagen = 0;
    }
    uit.push(
      <li
        key={i}
        className={cn(
          "flex gap-2 px-3 py-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]",
          regel.soort === "weg" && "bg-destructive/10 text-destructive",
          regel.soort === "erbij" && "bg-success/12 text-success",
        )}
      >
        <span aria-hidden className="w-3 shrink-0 select-none">
          {regel.soort === "weg" ? "−" : regel.soort === "erbij" ? "+" : " "}
        </span>
        <span className="sr-only">{regel.soort === "weg" ? "weg: " : regel.soort === "erbij" ? "erbij: " : ""}</span>
        <span>{regel.tekst || " "}</span>
      </li>,
    );
  });
  if (overgeslagen > 0) {
    uit.push(
      <li key="eind" className="px-3 py-1 text-center text-muted-foreground">
        … {overgeslagen} {overgeslagen === 1 ? "regel" : "regels"} gelijk …
      </li>,
    );
  }
  return <ol className="overflow-hidden rounded-lg border border-border font-mono text-xs leading-relaxed">{uit}</ol>;
}

export function Geschiedenis({
  versies,
  van,
  naar,
}: {
  /** De huidige versie eerst, daarna de bewaarde, nieuwste eerst. */
  versies: Versie[];
  van?: string;
  naar?: string;
}) {
  const nu = versies[0];
  const oud = versies.find((v) => v.id === van) ?? versies[1];
  const nieuw = versies.find((v) => v.id === naar) ?? nu;
  const label = (versie: Versie) =>
    versie.id === "nu" ? "de huidige versie" : `de versie van ${formatteerTijdstempel(versie.op)}`;

  return (
    <div className="space-y-5">
      {versies.length < 2 ? (
        <p className="text-sm text-muted-foreground">Er is nog geen eerdere versie bewaard.</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Verschil tussen {label(oud)} en {label(nieuw)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {oud.id === nieuw.id ? (
              <p className="text-sm text-muted-foreground">Kies twee verschillende versies.</p>
            ) : (
              <Verschil regels={verschil(oud.regels, nieuw.regels)} />
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Versies</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Terugzetten is zelf een formulier; de keuzerondjes horen via form= bij Vergelijk. */}
          <div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="w-10 pb-2 font-medium">Van</th>
                  <th className="w-10 pb-2 font-medium">Naar</th>
                  <th className="pb-2 font-medium">Versie</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {versies.map((versie) => (
                  <tr key={versie.id}>
                    <td className="py-2 align-top">
                      <input type="radio" form="vergelijk-versies" name="van" value={versie.id} defaultChecked={versie.id === oud?.id} aria-label={`Van ${label(versie)}`} className="size-4" />
                    </td>
                    <td className="py-2 align-top">
                      <input type="radio" form="vergelijk-versies" name="naar" value={versie.id} defaultChecked={versie.id === nieuw.id} aria-label={`Naar ${label(versie)}`} className="size-4" />
                    </td>
                    <td className="py-2 align-top">
                      <span className="font-medium">
                        {versie.id === "nu" ? "Huidige versie" : formatteerTijdstempel(versie.op)}
                      </span>
                      {versie.door ? <span className="text-muted-foreground"> · {versie.door}</span> : null}
                      {versie.id === "nu" ? (
                        <span className="text-muted-foreground"> · {formatteerTijdstempel(versie.op)}</span>
                      ) : null}
                      {versie.reden ? (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          <Badge variant={versie.reden.startsWith("verwijderd") ? "fout" : "neutraal"}>
                            {versie.reden.split(" op ")[0]}
                          </Badge>{" "}
                          {versie.reden.slice(versie.reden.split(" op ")[0].length)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 text-right align-top">
                      {versie.id === "nu" ? null : (
                        <BevestigKnop
                          actie={zetTerug}
                          vraag={`Deze versie van ${formatteerTijdstempel(versie.op)} terugzetten? Wat er nu staat, blijft in de geschiedenis.`}
                          velden={{ id: versie.id }}
                          size="sm"
                        >
                          <Undo2 />
                          Terugzetten
                        </BevestigKnop>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {versies.length > 1 ? (
              <form id="vergelijk-versies" method="get">
                <Button type="submit" variant="outline" className="mt-3">
                  <GitCompare />
                  Vergelijk
                </Button>
              </form>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function TerugNaar({ href, titel }: { href: string; titel: string }) {
  return (
    <Link href={href} className="text-sm underline underline-offset-2">
      Terug naar {titel}
    </Link>
  );
}
