import { z } from "zod";

import { heeftMobielNummer, vindGeheim } from "./geheimen";
import { schoonVelden, soortVan, type Velden } from "./soorten";

// Het bestand waarmee je de kennisbank in één keer vult: JSON met documenten en
// items. De export in de kennisbank levert precies dezelfde vorm.

const kort = z.string().trim().max(180);

const bestand = z.object({
  documenten: z.array(
    z.object({
      slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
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

/** Waarom een kaartje niet opgeslagen mag worden, of niets als het mag. */
export function controleerItem(soort: string, titel: string, velden: Velden, overig = ""): string | undefined {
  const alles = [titel, overig, ...Object.values(velden).flat()].join("\n");
  const geheim = vindGeheim(alles);
  if (geheim) return `Hier lijkt ${geheim} in te staan. Dat hoort in de wachtwoordkluis, niet hier.`;
  if (soort === "persoon" && heeftMobielNummer(alles)) {
    return "Zet geen mobiele nummers bij personen; die horen in het besturenoverzicht.";
  }
  if (velden.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(velden.email))) {
    return "Dit is geen geldig e-mailadres.";
  }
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
    const geheim = vindGeheim([document.titel, document.bron, document.inhoud].join("\n"));
    if (geheim) throw new Error(`In "${document.titel}" lijkt ${geheim} te staan. Haal dat eerst weg.`);
  }
  return {
    documenten: uitkomst.data.documenten,
    items: uitkomst.data.items.map((item) => {
      const soort = soortVan(item.soort);
      if (!soort) throw new Error(`"${item.titel}" heeft een onbekende soort (${item.soort}).`);
      const velden = schoonVelden(soort, item.velden);
      const fout = controleerItem(soort.sleutel, item.titel, velden, item.bron);
      if (fout) throw new Error(`${item.titel}: ${fout}`);
      return { ...item, velden };
    }),
  };
}
