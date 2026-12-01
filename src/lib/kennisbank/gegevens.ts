import "server-only";

import { db } from "@/lib/db";

import { SOORTEN, leesVelden, soortVan, type Soort, type Velden } from "./soorten";
import { documentAdres, knipOpKoppen } from "./tekst";
import type { Zoekstuk } from "./zoeken";

export interface Item {
  id: string;
  soort: Soort;
  titel: string;
  volgorde: number;
  velden: Velden;
  documentSlug: string | null;
  kop: string;
  bron: string;
  stand: string;
  versie: number;
  bijgewerktOp: Date;
  bijgewerktDoor: string;
}

type Rij = Omit<Item, "soort" | "velden"> & { soort: string; velden: string };

function maakItem(rij: Rij): Item | null {
  const soort = soortVan(rij.soort);
  return soort ? { ...rij, soort, velden: leesVelden(soort, rij.velden) } : null;
}

export async function haalItems(soort?: string): Promise<Item[]> {
  const rijen = await db.kennisitem.findMany({
    where: soort ? { soort } : undefined,
    orderBy: [{ volgorde: "asc" }, { titel: "asc" }],
  });
  return rijen.flatMap((rij) => maakItem(rij) ?? []);
}

export async function haalItem(id: string): Promise<Item | null> {
  const rij = await db.kennisitem.findUnique({ where: { id } });
  return rij ? maakItem(rij) : null;
}

/** Zonder de tekst zelf: voor lijsten en keuzemenu's. */
export const haalDocumentlijst = () =>
  db.kennisdocument.findMany({
    select: { slug: true, titel: true, groep: true, stand: true, bijgewerktOp: true },
    // "Overdracht" komt na "Archief" in het alfabet, maar moet bovenaan.
    orderBy: [{ groep: "desc" }, { volgorde: "asc" }, { titel: "asc" }],
  });

export const haalDocument = (slug: string) =>
  db.kennisdocument.findUnique({ where: { slug } });

/** Alles wat doorzoekbaar is. Alleen aanroepen ná de controle op het bestuur. */
export async function haalZoekstukken(): Promise<Zoekstuk[]> {
  const [documenten, items] = await Promise.all([db.kennisdocument.findMany(), haalItems()]);
  return [
    ...items.map((item) => ({
      type: item.soort.enkelvoud.replace(/^./, (teken) => teken.toUpperCase()),
      titel: item.titel,
      tekst: item.soort.velden
        .filter((veld) => veld.type !== "maanden")
        .map((veld) => {
          const waarde = item.velden[veld.sleutel];
          return Array.isArray(waarde) ? waarde.join(" · ") : waarde;
        })
        .filter(Boolean)
        .join(" · "),
      href: `/kennisbank/${item.soort.pad}#${item.id}`,
      herkomst: item.stand ? `Stand ${item.stand}` : undefined,
    })),
    ...documenten.flatMap((document) =>
      knipOpKoppen(document.inhoud).map((deel) => ({
        type: "Document",
        titel: document.titel,
        kop: deel.kop?.tekst,
        tekst: deel.inhoud,
        href: `${documentAdres(document.slug)}${deel.kop ? `#${deel.kop.id}` : ""}`,
        herkomst: document.groep,
      })),
    ),
  ];
}

export async function telKennisbank() {
  const [documenten, perSoort] = await Promise.all([
    db.kennisdocument.count(),
    db.kennisitem.groupBy({ by: ["soort"], _count: true }),
  ]);
  return {
    documenten,
    soorten: SOORTEN.map((soort) => ({
      soort,
      aantal: perSoort.find((rij) => rij.soort === soort.sleutel)?._count ?? 0,
    })),
  };
}
