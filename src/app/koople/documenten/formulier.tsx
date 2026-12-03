"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, PenLine, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";

import { bewaarDocument } from "../acties";
import { Documenttekst } from "../markdown";

export interface BestaandDocument {
  id: string;
  slug: string;
  titel: string;
  groep: string;
  volgorde: number;
  bron: string;
  stand: string;
  inhoud: string;
  versie: number;
}

export function DocumentFormulier({
  document,
  groepen,
  begintitel = "",
}: {
  document?: BestaandDocument;
  groepen: string[];
  begintitel?: string;
}) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(bewaarDocument, {});
  // Alles in de state: na een foutmelding mag er geen letter verloren gaan.
  const [velden, setVelden] = useState({
    titel: document?.titel ?? begintitel,
    groep: document?.groep ?? groepen[0] ?? "",
    volgorde: String(document?.volgorde ?? 0),
    stand: document?.stand ?? "",
    bron: document?.bron ?? "",
    inhoud: document?.inhoud ?? "",
  });
  const [voorbeeld, setVoorbeeld] = useState(false);
  const zet =
    (naam: keyof typeof velden) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setVelden((nu) => ({ ...nu, [naam]: e.target.value }));
  const koppel = (naam: keyof typeof velden) => ({
    id: naam,
    name: naam,
    value: velden[naam],
    onChange: zet(naam),
  });

  return (
    <form action={actie} className="space-y-5">
      {document ? (
        <>
          <input type="hidden" name="id" value={document.id} />
          <input type="hidden" name="versie" value={document.versie} />
        </>
      ) : null}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Veld label="Titel" htmlFor="titel" verplicht>
            <Input {...koppel("titel")} required maxLength={180} />
          </Veld>
          <Veld label="Kopje in de lijst" htmlFor="groep" verplicht toelichting="Kies een bestaand kopje of typ een nieuw.">
            <Input {...koppel("groep")} list="groepen" required maxLength={180} />
          </Veld>
          <datalist id="groepen">
            {groepen.map((groep) => (
              <option key={groep} value={groep} />
            ))}
          </datalist>
          <Veld label="Stand" htmlFor="stand" toelichting="Vanaf wanneer dit klopt, bijvoorbeeld 1 dec 2026.">
            <Input {...koppel("stand")} maxLength={180} />
          </Veld>
          <Veld label="Plek in de lijst" htmlFor="volgorde" toelichting="Laag komt eerst.">
            <Input {...koppel("volgorde")} inputMode="numeric" />
          </Veld>
          <Veld label="Bron" htmlFor="bron" className="sm:col-span-2">
            <Input {...koppel("bron")} maxLength={180} />
          </Veld>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              ### kopje · **vet** · - opsomming · [tekst](adres)
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => setVoorbeeld(!voorbeeld)}>
              {voorbeeld ? <PenLine /> : <Eye />}
              {voorbeeld ? "Verder schrijven" : "Voorbeeld bekijken"}
            </Button>
          </div>
          <div hidden={voorbeeld}>
            <Textarea
              {...koppel("inhoud")}
              id="documenttekst"
              aria-label="Tekst"
              required
              rows={28}
              className="font-mono text-[0.8rem] leading-relaxed"
            />
          </div>
          {voorbeeld ? <Documenttekst tekst={velden.inhoud} /> : null}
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
          <Link href={document ? `/koople/documenten/${document.slug}` : "/koople/documenten"}>Annuleren</Link>
        </Button>
      </div>
    </form>
  );
}
