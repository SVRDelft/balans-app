"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { Plus, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";
import { MAANDEN, isLijsttype, type Soort, type Velden, type Veldsoort } from "@/lib/kennisbank/soorten";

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
  href: string;
}

const KORT = ["regel", "email", "telefoon", "url", "keuze"];

export function ItemFormulier({
  soort,
  item,
  begintitel = "",
  documenten,
  titels,
}: {
  soort: Soort;
  item?: BestaandItem;
  begintitel?: string;
  documenten: { slug: string; titel: string; groep: string }[];
  /** Per doel (soort of "document") de bestaande titels, om verwijzingen te kiezen. */
  titels: Record<string, string[]>;
}) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(bewaarItem, {});
  // Alles in de state: na een foutmelding mag er geen letter verloren gaan.
  const [waarden, setWaarden] = useState<Record<string, string>>(() => ({
    titel: item?.titel ?? begintitel,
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
  const zet = (naam: string, waarde: string) => setWaarden((nu) => ({ ...nu, [naam]: waarde }));
  const koppel = (naam: string) => ({
    id: naam,
    name: naam,
    value: waarden[naam] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => zet(naam, e.target.value),
  });

  const veldVoor = (veld: Veldsoort) => {
    const breed = !KORT.includes(veld.type);
    const gemeen = { label: veld.label, htmlFor: veld.sleutel, toelichting: veld.hulp, className: breed ? "sm:col-span-2" : undefined };
    switch (veld.type) {
      case "maanden":
        return (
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
                        setMaanden((nu) => (e.target.checked ? [...nu, waarde] : nu.filter((m) => m !== waarde)))
                      }
                    />
                    {maand}
                  </label>
                );
              })}
            </div>
            {veld.hulp ? <p className="mt-1 text-xs text-muted-foreground">{veld.hulp}</p> : null}
          </fieldset>
        );
      case "keuze":
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Select {...koppel(veld.sleutel)}>
              <option value="">Niet ingevuld</option>
              {veld.opties?.map((optie) => (
                <option key={optie} value={optie}>
                  {optie}
                </option>
              ))}
            </Select>
          </Veld>
        );
      case "email":
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Input {...koppel(veld.sleutel)} type="email" autoComplete="off" maxLength={180} />
          </Veld>
        );
      case "telefoon":
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Input {...koppel(veld.sleutel)} type="tel" inputMode="tel" autoComplete="off" maxLength={20} placeholder="06 12345678" />
          </Veld>
        );
      case "url":
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Input {...koppel(veld.sleutel)} inputMode="url" autoComplete="off" maxLength={500} placeholder="https://" />
          </Veld>
        );
      case "regel":
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Input {...koppel(veld.sleutel)} maxLength={500} />
          </Veld>
        );
      case "verwijzing":
        return (
          <VerwijzingVeld
            key={veld.sleutel}
            veld={veld}
            waarde={waarden[veld.sleutel] ?? ""}
            onChange={(waarde) => zet(veld.sleutel, waarde)}
            keuzes={titels[veld.doel ?? ""] ?? []}
          />
        );
      default:
        return (
          <Veld key={veld.sleutel} {...gemeen}>
            <Textarea
              {...koppel(veld.sleutel)}
              rows={veld.type === "markdown" ? 12 : isLijsttype(veld.type) ? 5 : 3}
              className={veld.type === "markdown" ? "font-mono text-[0.85rem]" : undefined}
            />
          </Veld>
        );
    }
  };

  const groep = (filter: (veld: Veldsoort) => boolean) => soort.velden.filter(filter).map(veldVoor);
  const isOver = (veld: Veldsoort) => veld.type === "markdown";
  const isTags = (veld: Veldsoort) => veld.sleutel === "tags";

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
          <Veld
            label={soort.titelLabel}
            htmlFor="titel"
            verplicht
            className="sm:col-span-2"
            toelichting={item ? "Het adres van de pagina blijft gelijk als je de titel verandert." : undefined}
          >
            <Input {...koppel("titel")} required maxLength={180} />
          </Veld>
          {groep(isOver)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Vaste gegevens</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {groep((veld) => !isOver(veld) && !isTags(veld) && veld.type !== "verwijzing")}
        </CardContent>
      </Card>
      {soort.velden.some((veld) => veld.type === "verwijzing") ? (
        <Card>
          <CardHeader>
            <CardTitle>Links naar andere pagina&apos;s</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">{groep((veld) => veld.type === "verwijzing")}</CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Categorieën en bron</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {groep(isTags)}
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
          <Veld label="Stand" htmlFor="stand" toelichting="Vanaf wanneer dit klopt, bijvoorbeeld 1 dec 2026. Na een jaar vraagt Koople om te checken.">
            <Input {...koppel("stand")} maxLength={180} />
          </Veld>
          <Veld label="Plek in de lijst" htmlFor="volgorde" toelichting="Laag komt eerst; gelijk gaat op naam.">
            <Input {...koppel("volgorde")} inputMode="numeric" />
          </Veld>
        </CardContent>
      </Card>
      {staat.fout ? (
        <Melding toon="fout">
          {staat.fout}
          {staat.fout.includes("in de kluis") ? (
            <>
              {" "}
              <Link href="/koople/kluis" className="font-medium underline">
                Naar de kluis
              </Link>
            </>
          ) : null}
        </Melding>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={bezig}>
          <Save />
          {bezig ? "Bezig…" : "Opslaan"}
        </Button>
        <Button variant="ghost" asChild>
          <Link href={item?.href ?? `/koople/${soort.pad}`}>Annuleren</Link>
        </Button>
      </div>
    </form>
  );
}

/** Een lijst titels, met een zoekveld om een bestaande pagina toe te voegen. */
function VerwijzingVeld({
  veld,
  waarde,
  onChange,
  keuzes,
}: {
  veld: Veldsoort;
  waarde: string;
  onChange: (waarde: string) => void;
  keuzes: string[];
}) {
  const lijstId = useId();
  const [zoek, setZoek] = useState("");
  const voegToe = () => {
    const titel = zoek.trim();
    if (!titel) return;
    const regels = waarde.split("\n").map((r) => r.trim()).filter(Boolean);
    if (!regels.includes(titel)) onChange([...regels, titel].join("\n"));
    setZoek("");
  };
  return (
    <Veld
      label={veld.label}
      htmlFor={veld.sleutel}
      toelichting="Eén titel per regel. Bestaat de pagina nog niet, dan wordt het een rode link."
    >
      <Textarea id={veld.sleutel} name={veld.sleutel} value={waarde} onChange={(e) => onChange(e.target.value)} rows={4} />
      <div className="mt-1.5 flex gap-1.5">
        <Input
          list={lijstId}
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              voegToe();
            }
          }}
          placeholder="Zoek een pagina"
          aria-label={`Pagina toevoegen aan ${veld.label}`}
          className="h-8"
        />
        <datalist id={lijstId}>
          {keuzes.map((titel) => (
            <option key={titel} value={titel} />
          ))}
        </datalist>
        <Button type="button" variant="outline" size="sm" onClick={voegToe}>
          <Plus />
          Toevoegen
        </Button>
      </div>
    </Veld>
  );
}
