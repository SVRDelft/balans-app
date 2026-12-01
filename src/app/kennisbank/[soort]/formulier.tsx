"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";
import { MAANDEN, type Soort, type Velden } from "@/lib/kennisbank/soorten";

import { bewaarItem } from "../acties";

export interface BestaandItem {
  id: string;
  titel: string;
  volgorde: number;
  velden: Velden;
  documentSlug: string | null;
  kop: string;
  bron: string;
  stand: string;
  versie: number;
}

export function ItemFormulier({
  soort,
  item,
  documenten,
}: {
  soort: Soort;
  item?: BestaandItem;
  documenten: { slug: string; titel: string; groep: string }[];
}) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(bewaarItem, {});
  // Alles in de state: na een foutmelding mag er geen letter verloren gaan.
  const [waarden, setWaarden] = useState<Record<string, string>>(() => ({
    titel: item?.titel ?? "",
    documentSlug: item?.documentSlug ?? "",
    kop: item?.kop ?? "",
    bron: item?.bron ?? "",
    stand: item?.stand ?? "",
    volgorde: String(item?.volgorde ?? 0),
    ...Object.fromEntries(
      soort.velden
        .filter((veld) => veld.type !== "maanden")
        .map((veld) => {
          const waarde = item?.velden[veld.sleutel] ?? "";
          return [veld.sleutel, Array.isArray(waarde) ? waarde.join("\n") : waarde];
        }),
    ),
  }));
  const [maanden, setMaanden] = useState<string[]>(() => {
    const waarde = item?.velden.maanden;
    return Array.isArray(waarde) ? waarde : [];
  });
  const koppel = (naam: string) => ({
    id: naam,
    name: naam,
    value: waarden[naam] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setWaarden((nu) => ({ ...nu, [naam]: e.target.value })),
  });

  return (
    <form action={actie} className="space-y-5">
      <input type="hidden" name="soort" value={soort.sleutel} />
      {item ? (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="versie" value={item.versie} />
        </>
      ) : null}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Veld label={soort.titelLabel} htmlFor="titel" verplicht className="sm:col-span-2">
            <Input {...koppel("titel")} required maxLength={180} />
          </Veld>
          {soort.velden.map((veld) =>
            veld.type === "maanden" ? (
              <fieldset key={veld.sleutel} className="sm:col-span-2">
                <legend className="mb-1.5 text-sm font-medium">{veld.label}</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {MAANDEN.map((maand, i) => {
                    const waarde = String(i + 1);
                    return (
                      <label key={maand} className="flex min-h-8 items-center gap-1.5 text-sm">
                        <input
                          type="checkbox"
                          name={veld.sleutel}
                          value={waarde}
                          checked={maanden.includes(waarde)}
                          onChange={(e) =>
                            setMaanden((nu) =>
                              e.target.checked ? [...nu, waarde] : nu.filter((m) => m !== waarde),
                            )
                          }
                        />
                        {maand}
                      </label>
                    );
                  })}
                </div>
                {veld.hulp ? <p className="mt-1 text-xs text-muted-foreground">{veld.hulp}</p> : null}
              </fieldset>
            ) : veld.type === "regel" ? (
              <Veld key={veld.sleutel} label={veld.label} htmlFor={veld.sleutel} toelichting={veld.hulp}>
                <Input {...koppel(veld.sleutel)} maxLength={500} />
              </Veld>
            ) : (
              <Veld
                key={veld.sleutel}
                label={veld.label}
                htmlFor={veld.sleutel}
                toelichting={veld.hulp}
                className="sm:col-span-2"
              >
                <Textarea {...koppel(veld.sleutel)} rows={veld.type === "lijst" ? 6 : 4} />
              </Veld>
            ),
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Veld label="Staat in document" htmlFor="documentSlug">
            <Select {...koppel("documentSlug")}>
              <option value="">Geen document</option>
              {documenten.map((document) => (
                <option key={document.slug} value={document.slug}>
                  {document.titel}
                </option>
              ))}
            </Select>
          </Veld>
          <Veld label="Onder het kopje" htmlFor="kop" toelichting="Precies zoals het in het document staat.">
            <Input {...koppel("kop")} maxLength={180} />
          </Veld>
          <Veld label="Andere bron" htmlFor="bron">
            <Input {...koppel("bron")} maxLength={180} />
          </Veld>
          <Veld label="Stand" htmlFor="stand" toelichting="Vanaf wanneer dit klopt, bijvoorbeeld 1 dec 2026.">
            <Input {...koppel("stand")} maxLength={180} />
          </Veld>
          <Veld label="Plek in de lijst" htmlFor="volgorde" toelichting="Laag komt eerst; gelijk gaat op naam.">
            <Input {...koppel("volgorde")} inputMode="numeric" />
          </Veld>
        </CardContent>
      </Card>
      {staat.fout ? <Melding toon="fout">{staat.fout}</Melding> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={bezig}>
          <Save />
          {bezig ? "Bezig…" : "Opslaan"}
        </Button>
        <Button variant="ghost" asChild>
          <Link href={`/kennisbank/${soort.pad}`}>Annuleren</Link>
        </Button>
      </div>
    </form>
  );
}
