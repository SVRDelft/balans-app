import "server-only";

import { db } from "@/lib/db";

import { itemAdres, maakLinkindex, verwijzerVanItem, type Linkindex, type Linkpagina, type Verwijzer } from "./links";
import { leesVelden } from "./omzetten";
import { SOORTEN, lijstVan, soortVan, type Soort, type Velden } from "./soorten";
import { documentAdres, knipOpKoppen } from "./tekst";
import type { Zoekstuk } from "./zoeken";

// Alles wat Koople uit de database leest. De kluis staat hier bewust niet in:
// die heeft een eigen module en komt nooit in zoeken of exports.

export interface Item {
  id: string;
  soort: Soort;
  titel: string;
  slug: string;
  volgorde: number;
  velden: Velden;
  documentSlug: string | null;
  kop: string;
  bron: string;
  stand: string;
  versie: number;
  bijgewerktOp: Date;
  bijgewerktDoor: string;
  href: string;
}

type Rij = Omit<Item, "soort" | "velden" | "href"> & { soort: string; velden: string };

export function maakItem(rij: Rij): Item | null {
  const soort = soortVan(rij.soort);
  return soort
    ? { ...rij, soort, velden: leesVelden(soort, rij.velden), href: itemAdres(soort.pad, rij.slug) }
    : null;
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

/** Op adres; een oud adres met het id erin geeft de pagina ook, om door te sturen. */
export async function haalItemOpSlug(soort: Soort, slug: string): Promise<Item | null> {
  const rij =
    (await db.kennisitem.findUnique({ where: { soort_slug: { soort: soort.sleutel, slug } } })) ??
    (await db.kennisitem.findFirst({ where: { soort: soort.sleutel, id: slug } }));
  return rij ? maakItem(rij) : null;
}

/** Zonder de tekst zelf: voor lijsten en keuzemenu's. */
export const haalDocumentlijst = () =>
  db.kennisdocument.findMany({
    select: { slug: true, titel: true, groep: true, stand: true, bijgewerktOp: true, bijgewerktDoor: true },
    // "Overdracht" komt na "Archief" in het alfabet, maar moet bovenaan.
    orderBy: [{ groep: "desc" }, { volgorde: "asc" }, { titel: "asc" }],
  });

export const haalDocument = (slug: string) => db.kennisdocument.findUnique({ where: { slug } });

export interface Samenhang {
  items: Item[];
  index: Linkindex;
  verwijzers: Verwijzer[];
}

/** Alle pagina's, om links op te lossen en "Wordt genoemd in" te maken. */
export async function haalSamenhang(): Promise<Samenhang> {
  const [items, documenten] = await Promise.all([
    haalItems(),
    db.kennisdocument.findMany({ select: { slug: true, titel: true, inhoud: true } }),
  ]);
  const paginas: Linkpagina[] = [
    ...items.map((item) => ({ doel: item.soort.sleutel, titel: item.titel, slug: item.slug, href: item.href })),
    ...documenten.map((d) => ({ doel: "document", titel: d.titel, slug: d.slug, href: documentAdres(d.slug) })),
  ];
  return {
    items,
    index: maakLinkindex(paginas),
    verwijzers: [
      ...items.map((item) => verwijzerVanItem(item.soort, item, item.href)),
      ...documenten.map((d) => ({
        doel: "document",
        titel: d.titel,
        href: documentAdres(d.slug),
        teksten: [d.inhoud],
        verwijzingen: [],
      })),
    ],
  };
}

const metHoofdletter = (tekst: string) => tekst.replace(/^./, (teken) => teken.toUpperCase());

/** Alles wat doorzoekbaar is. Alleen aanroepen ná de controle op het bestuur. */
export async function haalZoekstukken(): Promise<Zoekstuk[]> {
  const [documenten, items] = await Promise.all([db.kennisdocument.findMany(), haalItems()]);
  return [
    ...items.map((item) => ({
      type: metHoofdletter(item.soort.enkelvoud),
      titel: item.titel,
      tekst: item.soort.velden
        .filter((veld) => veld.type !== "maanden")
        .map((veld) => lijstVan(item.velden, veld.sleutel).join(" · "))
        .filter(Boolean)
        .join(" · "),
      href: item.href,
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

export async function telKoople() {
  const [documenten, items] = await Promise.all([db.kennisdocument.count(), haalItems()]);
  const tags = new Map<string, number>();
  for (const item of items) {
    for (const tag of lijstVan(item.velden, "tags")) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  }
  return {
    documenten,
    items,
    soorten: SOORTEN.map((soort) => ({
      soort,
      aantal: items.filter((item) => item.soort.sleutel === soort.sleutel).length,
    })),
    tags: [...tags].sort((a, b) => a[0].localeCompare(b[0], "nl")),
  };
}

export interface Wijziging {
  titel: string;
  soort: string;
  href: string;
  op: Date;
  door: string;
}

/** De laatste wijzigingen aan pagina's en documenten. */
export async function haalRecent(aantal = 10): Promise<Wijziging[]> {
  const [items, documenten] = await Promise.all([
    db.kennisitem.findMany({
      select: { soort: true, titel: true, slug: true, bijgewerktOp: true, bijgewerktDoor: true },
      orderBy: { bijgewerktOp: "desc" },
      take: aantal,
    }),
    db.kennisdocument.findMany({
      select: { slug: true, titel: true, bijgewerktOp: true, bijgewerktDoor: true },
      orderBy: { bijgewerktOp: "desc" },
      take: aantal,
    }),
  ]);
  return [
    ...items.flatMap((rij) => {
      const soort = soortVan(rij.soort);
      return soort
        ? [{ titel: rij.titel, soort: metHoofdletter(soort.enkelvoud), href: itemAdres(soort.pad, rij.slug), op: rij.bijgewerktOp, door: rij.bijgewerktDoor }]
        : [];
    }),
    ...documenten.map((rij) => ({
      titel: rij.titel,
      soort: "Document",
      href: documentAdres(rij.slug),
      op: rij.bijgewerktOp,
      door: rij.bijgewerktDoor,
    })),
  ]
    .sort((a, b) => b.op.getTime() - a.op.getTime())
    .slice(0, aantal);
}

/** Per soort (en "document") alle titels: om in het formulier een link te kiezen. */
export async function haalTitels(): Promise<Record<string, string[]>> {
  const [items, documenten] = await Promise.all([
    db.kennisitem.findMany({ select: { soort: true, titel: true }, orderBy: { titel: "asc" } }),
    db.kennisdocument.findMany({ select: { titel: true }, orderBy: { titel: "asc" } }),
  ]);
  const uit: Record<string, string[]> = { document: documenten.map((d) => d.titel) };
  for (const rij of items) (uit[rij.soort] ??= []).push(rij.titel);
  return uit;
}
