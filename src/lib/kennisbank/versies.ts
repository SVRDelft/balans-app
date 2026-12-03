import { isLijsttype, MAANDEN, type Soort, type Velden } from "./soorten";

// Geschiedenis: een versie als leesbare regels, het verschil tussen twee
// versies, en of een pagina nagekeken moet worden.

export type Verschilregel = { soort: "gelijk" | "weg" | "erbij"; tekst: string };

/** Regel-voor-regel verschil (langste gemeenschappelijke deel). */
export function verschil(oud: string[], nieuw: string[]): Verschilregel[] {
  // Gelijke begin- en eindstukken eerst weg: dat houdt de tabel klein.
  let begin = 0;
  while (begin < oud.length && begin < nieuw.length && oud[begin] === nieuw[begin]) begin++;
  let eind = 0;
  while (
    eind < oud.length - begin &&
    eind < nieuw.length - begin &&
    oud[oud.length - 1 - eind] === nieuw[nieuw.length - 1 - eind]
  ) {
    eind++;
  }
  const a = oud.slice(begin, oud.length - eind);
  const b = nieuw.slice(begin, nieuw.length - eind);
  const kop = oud.slice(0, begin).map((tekst) => ({ soort: "gelijk" as const, tekst }));
  const staart = oud.slice(oud.length - eind).map((tekst) => ({ soort: "gelijk" as const, tekst }));

  // Te groot om netjes uit te rekenen: dan alles weg en alles erbij.
  if (a.length * b.length > 4_000_000) {
    return [
      ...kop,
      ...a.map((tekst) => ({ soort: "weg" as const, tekst })),
      ...b.map((tekst) => ({ soort: "erbij" as const, tekst })),
      ...staart,
    ];
  }

  const breedte = b.length + 1;
  const tabel = new Uint32Array((a.length + 1) * breedte);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      tabel[i * breedte + j] =
        a[i] === b[j]
          ? tabel[(i + 1) * breedte + j + 1] + 1
          : Math.max(tabel[(i + 1) * breedte + j], tabel[i * breedte + j + 1]);
    }
  }
  const midden: Verschilregel[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      midden.push({ soort: "gelijk", tekst: a[i] });
      i++;
      j++;
    } else if (tabel[(i + 1) * breedte + j] >= tabel[i * breedte + j + 1]) {
      midden.push({ soort: "weg", tekst: a[i++] });
    } else {
      midden.push({ soort: "erbij", tekst: b[j++] });
    }
  }
  while (i < a.length) midden.push({ soort: "weg", tekst: a[i++] });
  while (j < b.length) midden.push({ soort: "erbij", tekst: b[j++] });
  return [...kop, ...midden, ...staart];
}

/** Een pagina als regels tekst, om versies te vergelijken. */
export function alsRegels(
  soort: Soort,
  pagina: { titel: string; velden: Velden; stand?: string; bron?: string },
): string[] {
  const regels = [`${soort.titelLabel}: ${pagina.titel}`];
  for (const veld of soort.velden) {
    const waarde = pagina.velden[veld.sleutel];
    if (!waarde || waarde.length === 0) continue;
    if (veld.type === "maanden" && Array.isArray(waarde)) {
      regels.push(`${veld.label}: ${waarde.map((m) => MAANDEN[Number(m) - 1]).join(", ")}`);
    } else if (isLijsttype(veld.type) && Array.isArray(waarde)) {
      regels.push(`${veld.label}:`, ...waarde.map((regel) => `  - ${regel}`));
    } else if (veld.type === "markdown" || veld.type === "tekst") {
      regels.push(`${veld.label}:`, ...String(waarde).split("\n"));
    } else {
      regels.push(`${veld.label}: ${waarde}`);
    }
  }
  if (pagina.stand) regels.push(`Stand: ${pagina.stand}`);
  if (pagina.bron) regels.push(`Bron: ${pagina.bron}`);
  return regels;
}

const MAANDNAMEN: Record<string, number> = {
  jan: 1, feb: 2, mrt: 3, maa: 3, apr: 4, mei: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, nov: 11, dec: 12,
};

/** "1 dec 2026", "nov 2026", "december 2026" of "2026-11-28" → een datum; anders niets. */
export function leesStand(stand: string): Date | undefined {
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(stand);
  if (iso) return new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  const treffer = /(?:(\d{1,2})\s+)?([a-z]{3})[a-z]*\.?\s+(\d{4})/i.exec(stand);
  if (treffer) {
    const maand = MAANDNAMEN[treffer[2].toLowerCase()];
    if (maand) return new Date(Date.UTC(Number(treffer[3]), maand - 1, Number(treffer[1] ?? 1)));
  }
  const jaar = /\b(20\d{2})\b/.exec(stand);
  return jaar ? new Date(Date.UTC(Number(jaar[1]), 0, 1)) : undefined;
}

const JAAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Waarom iemand moet nakijken of een pagina nog klopt, of niets. Geldt de
 * datum bij Stand, en anders de laatste wijziging; een persoon met status
 * "check" altijd.
 */
export function redenOmTeChecken(
  pagina: { stand: string; bijgewerktOp: Date; velden?: Velden; soort?: string },
  nu = new Date(),
): string | undefined {
  if (pagina.soort === "persoon" && pagina.velden?.status === "check") {
    return "Bij deze persoon staat status check: niet zeker of de gegevens nog kloppen.";
  }
  const stand = pagina.stand ? leesStand(pagina.stand) : undefined;
  const datum = stand ?? pagina.bijgewerktOp;
  if (nu.getTime() - datum.getTime() > JAAR_MS) {
    return stand
      ? `De stand is ${pagina.stand}, meer dan een jaar geleden.`
      : "Deze pagina is meer dan een jaar niet gewijzigd.";
  }
  return undefined;
}
