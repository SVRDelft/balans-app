// Telefoonnummers: alleen in de twee telefoonvelden bij personen. Overal anders
// houdt de app mobiele nummers tegen, zodat nummers van studenten niet per
// ongeluk in vrije tekst belanden.

/** Leeg mag; anders 8 tot 20 tekens, alleen cijfers, spaties en + - ( ). */
export const isGeldigTelefoonnummer = (nummer: string): boolean =>
  nummer === "" || (/^[0-9 +\-()]{8,20}$/.test(nummer) && (nummer.match(/\d/g)?.length ?? 0) >= 6);

/** Voor een tel:-link: alleen cijfers en een + vooraan. */
export function telLink(nummer: string): string {
  const cijfers = nummer.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
  return `tel:${cijfers.startsWith("00") ? `+${cijfers.slice(2)}` : cijfers}`;
}

const NUMMER =
  /(?:\b(?:tel(?:efoon)?|mobiel|mob|vast|nummer|nr)\.?\s*:?\s*)?((?:\+31|\b0031|\b0)[\s-]?(?:\(0\)[\s-]?)?(\d)(?:[\s-]?\d){8})(?!\d)/gi;

export interface Telefoonvondst {
  nummer: string;
  /** Het nummer met een woordje als "tel:" ervoor, zoals het in de tekst stond. */
  metLabel: string;
  mobiel: boolean;
}

/** Nederlandse telefoonnummers in een stuk tekst. */
export function vindTelefoonnummers(tekst: string): Telefoonvondst[] {
  return [...tekst.matchAll(NUMMER)].map((treffer) => ({
    nummer: treffer[1].trim(),
    metLabel: treffer[0],
    mobiel: treffer[2] === "6",
  }));
}

/** Mobiele nummers: bijna altijd van een student. */
export const heeftMobielNummer = (tekst: string): boolean =>
  /(?:\+31|\b0031|\b0)[\s-]?(?:\(0\))?[\s-]?6(?:[\s-]?\d){8}\b/.test(tekst);
