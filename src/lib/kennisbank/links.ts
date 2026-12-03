import { SOORTEN, soortVan, type Soort, type Velden } from "./soorten";
import { maakSlug, normaliseer } from "./tekst";

// Links tussen pagina's. In elke tekst wordt [[Titel]] (of [[Titel|andere
// tekst]]) een link; bestaat de pagina niet, dan wordt hij rood en maak je hem
// met één klik aan. Een verwijzingsveld werkt hetzelfde, maar weet al welke
// soort pagina het moet zijn.

export const KOOPLE = "/koople";

export const itemAdres = (pad: string, slug: string) => `${KOOPLE}/${pad}/${slug}`;

/** Waar je een pagina aanmaakt die nog niet bestaat. */
export function nieuwAdres(titel: string, doel?: string): string {
  const titelDeel = `titel=${encodeURIComponent(titel)}`;
  if (doel === "document") return `${KOOPLE}/documenten/nieuw?${titelDeel}`;
  const soort = doel ? soortVan(doel) : undefined;
  return soort ? `${KOOPLE}/${soort.pad}/nieuw?${titelDeel}` : `${KOOPLE}/nieuw?${titelDeel}`;
}

export const isNieuwAdres = (href: string) => /^\/koople\/(?:[a-z]+\/)?nieuw\?titel=/.test(href);

export interface Linkpagina {
  /** Soortsleutel, of "document". */
  doel: string;
  titel: string;
  slug: string;
  href: string;
}

export interface Linkindex {
  /** Zoekt een pagina op titel (of op het adres dat bij die titel hoort). */
  vind(titel: string, doel?: string): Linkpagina | undefined;
  paginas: Linkpagina[];
}

const sleutel = (tekst: string) => normaliseer(tekst.trim()).replace(/\s+/g, " ");

export function maakLinkindex(paginas: Linkpagina[]): Linkindex {
  const volgorde = [...SOORTEN.map((soort) => soort.sleutel), "document"];
  const gesorteerd = [...paginas].sort((a, b) => volgorde.indexOf(a.doel) - volgorde.indexOf(b.doel));
  const opTitel = new Map<string, Linkpagina[]>();
  const opSlug = new Map<string, Linkpagina[]>();
  for (const pagina of gesorteerd) {
    for (const [kaart, waarde] of [
      [opTitel, sleutel(pagina.titel)],
      [opSlug, pagina.slug],
    ] as const) {
      kaart.set(waarde, [...(kaart.get(waarde) ?? []), pagina]);
    }
  }
  return {
    paginas,
    vind(titel, doel) {
      const kies = (lijst?: Linkpagina[]) => lijst?.find((p) => !doel || p.doel === doel);
      // Op titel; anders op adres, zodat een link blijft werken als de titel
      // later anders gespeld wordt: het adres blijft namelijk gelijk.
      return kies(opTitel.get(sleutel(titel))) ?? kies(opSlug.get(maakSlug(titel)));
    },
  };
}

const WIKILINK = /\[\[([^[\]|\n]{1,180})(?:\|([^[\]\n]{1,180}))?\]\]/g;

/** Alle [[titels]] in een stuk tekst, zonder de code-blokken. */
export function wikilinksIn(markdown: string): string[] {
  const titels: string[] = [];
  bewerkBuitenCode(markdown, (stuk) => {
    for (const treffer of stuk.matchAll(WIKILINK)) titels.push(treffer[1].trim());
    return stuk;
  });
  return titels;
}

function bewerkBuitenCode(markdown: string, bewerk: (stuk: string) => string): string {
  // Even delen zijn gewone tekst, oneven delen code (``` blokken en `stukjes`).
  return markdown
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g)
    .map((deel, i) => (i % 2 === 0 ? bewerk(deel) : deel))
    .join("");
}

const ontsnapLabel = (tekst: string) => tekst.replace(/([\\[\]*_`])/g, "\\$1");

/** Maakt van [[Titel]] een gewone Markdown-link; naar een nieuwe pagina als hij niet bestaat. */
export function vervangWikilinks(markdown: string, index: Linkindex): string {
  return bewerkBuitenCode(markdown, (stuk) =>
    stuk.replace(WIKILINK, (_alles, titel: string, label?: string) => {
      const pagina = index.vind(titel);
      const href = pagina ? pagina.href : nieuwAdres(titel.trim());
      return `[${ontsnapLabel((label ?? titel).trim())}](<${href}>)`;
    }),
  );
}

export interface Verwijzer {
  doel: string;
  titel: string;
  href: string;
  /** Alle tekst waarin [[links]] kunnen staan. */
  teksten: string[];
  /** Verwijzingsvelden: doelsoort en titels. */
  verwijzingen: { doel: string; titels: string[] }[];
}

/** Velden en soort → wat er voor "Wordt genoemd in" nodig is. */
export function verwijzerVanItem(
  soort: Soort,
  item: { titel: string; velden: Velden },
  href: string,
): Verwijzer {
  return {
    doel: soort.sleutel,
    titel: item.titel,
    href,
    teksten: soort.velden
      .filter((veld) => ["markdown", "tekst", "lijst", "checklist"].includes(veld.type))
      .flatMap((veld) => item.velden[veld.sleutel] ?? []),
    verwijzingen: soort.velden
      .filter((veld) => veld.type === "verwijzing" && veld.doel)
      .map((veld) => {
        const waarde = item.velden[veld.sleutel];
        return { doel: veld.doel!, titels: Array.isArray(waarde) ? waarde : [] };
      }),
  };
}

/** Pagina's die naar deze pagina linken, met een [[link]] of via een verwijzingsveld. */
export function genoemdIn(pagina: Linkpagina, verwijzers: Verwijzer[], index: Linkindex): Verwijzer[] {
  const isDeze = (gevonden: Linkpagina | undefined) =>
    gevonden !== undefined && gevonden.doel === pagina.doel && gevonden.slug === pagina.slug;
  return verwijzers.filter((verwijzer) => {
    if (verwijzer.href === pagina.href) return false;
    return (
      verwijzer.verwijzingen.some(({ doel, titels }) => titels.some((titel) => isDeze(index.vind(titel, doel)))) ||
      verwijzer.teksten.some((tekst) => wikilinksIn(tekst).some((titel) => isDeze(index.vind(titel))))
    );
  });
}
