import { z } from "zod";

import { vindGeheim } from "./geheimen";
import { zetOm } from "./omzetten";
import { soortVan, type Soort, type Velden } from "./soorten";
import { heeftMobielNummer, isGeldigTelefoonnummer } from "./telefoon";

// Het bestand waarmee je Koople in één keer vult: JSON met documenten en items.
// De export levert precies dezelfde vorm. Een bestand uit de oude kennisbank
// (met Notities en Uitleg) gaat door dezelfde omzetting als de migratie.

const kort = z.string().trim().max(180);
const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

const bestand = z.object({
  documenten: z.array(
    z.object({
      slug,
      titel: kort.min(1),
      groep: kort.min(1),
      volgorde: z.number().int().default(0),
      bron: kort.default(""),
      stand: kort.default(""),
      inhoud: z.string().max(400_000),
    }),
  ),
  items: z.array(
    z.object({
      soort: z.string(),
      titel: kort.min(1),
      slug: slug.optional(),
      volgorde: z.number().int().default(0),
      velden: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
      documentSlug: z.string().max(80).nullish(),
      kop: kort.default(""),
      bron: kort.default(""),
      stand: kort.default(""),
    }),
  ),
});

export type Importbestand = z.infer<typeof bestand>;

export const KLUISMELDING = "Dit hoort in de kluis.";
export const TELEFOONMELDING = "Zet telefoonnummers in het veld Telefoon";

const geheimMelding = (geheim: string) => `Hier lijkt ${geheim} in te staan. ${KLUISMELDING}`;

/** Waarom een pagina niet opgeslagen mag worden, of niets als het mag. */
export function controleerItem(
  soortOfSleutel: Soort | string,
  titel: string,
  velden: Velden,
  overig = "",
): string | undefined {
  const soort = typeof soortOfSleutel === "string" ? soortVan(soortOfSleutel) : soortOfSleutel;
  if (!soort) return "Onbekende soort.";
  const telefoonvelden = soort.velden.filter((veld) => veld.type === "telefoon");
  const rest = Object.entries(velden)
    .filter(([sleutel]) => !telefoonvelden.some((veld) => veld.sleutel === sleutel))
    .flatMap(([, waarde]) => waarde);
  const alles = [titel, overig, ...Object.values(velden).flat()].join("\n");

  const geheim = vindGeheim(alles);
  if (geheim) return geheimMelding(geheim);
  for (const veld of telefoonvelden) {
    if (!isGeldigTelefoonnummer(String(velden[veld.sleutel] ?? ""))) {
      return `${veld.label}: alleen cijfers, spaties en + - ( ), 8 tot 20 tekens.`;
    }
  }
  if (heeftMobielNummer([titel, overig, ...rest].join("\n"))) {
    return telefoonvelden.length > 0 ? `${TELEFOONMELDING}.` : `${TELEFOONMELDING} van een persoon, niet hier.`;
  }
  for (const veld of soort.velden.filter((v) => v.type === "email")) {
    const adres = String(velden[veld.sleutel] ?? "");
    if (adres && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adres)) return `${veld.label}: dit is geen geldig e-mailadres.`;
  }
  return undefined;
}

/** Hetzelfde vangnet voor een document. */
export function controleerDocument(titel: string, bron: string, inhoud: string): string | undefined {
  const alles = [titel, bron, inhoud].join("\n");
  const geheim = vindGeheim(alles);
  if (geheim) return geheimMelding(geheim);
  if (heeftMobielNummer(alles)) return `${TELEFOONMELDING} van een persoon, niet in een document.`;
  return undefined;
}

/** Controleert een importbestand. Gooit met een leesbare melding als het niet klopt. */
export function leesImport(tekst: string): Importbestand {
  let ruw: unknown;
  try {
    ruw = JSON.parse(tekst.replace(/^﻿/, ""));
  } catch {
    throw new Error("Dit is geen geldig JSON-bestand.");
  }
  const uitkomst = bestand.safeParse(ruw);
  if (!uitkomst.success) {
    const eerste = uitkomst.error.issues[0];
    throw new Error(`Het bestand klopt niet bij ${eerste.path.join(".")}: ${eerste.message}`);
  }
  for (const document of uitkomst.data.documenten) {
    const fout = controleerDocument(document.titel, document.bron, document.inhoud);
    if (fout) throw new Error(`${document.titel}: ${fout}`);
  }
  return {
    documenten: uitkomst.data.documenten,
    items: uitkomst.data.items.map((item) => {
      const soort = soortVan(item.soort);
      if (!soort) throw new Error(`"${item.titel}" heeft een onbekende soort (${item.soort}).`);
      const { velden } = zetOm(soort, item.velden);
      const fout = controleerItem(soort, item.titel, velden, item.bron);
      if (fout) throw new Error(`${item.titel}: ${fout}`);
      return { ...item, velden };
    }),
  };
}
