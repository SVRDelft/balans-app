import { normaliseer, zonderOpmaak } from "./tekst";

// Zoeken over alle documenten en kaartjes. Bewust zonder bibliotheek: in het
// Nederlands staan woorden aan elkaar ("herdenkingskrans"), dus midden in een
// woord zoeken moet kunnen, en dat doen de gangbare zoekbibliotheken niet.

export interface Zoekstuk {
  /** Wat het is, bijvoorbeeld "Persoon" of "Document". */
  type: string;
  titel: string;
  /** Kopje binnen een document. */
  kop?: string;
  tekst: string;
  href: string;
  /** Waar het uit komt, bijvoorbeeld "Overdracht DB 62". */
  herkomst?: string;
}

export interface Fragment {
  tekst: string;
  raak: boolean;
}

export interface Treffer extends Omit<Zoekstuk, "tekst"> {
  fragmenten: Fragment[];
}

/** Hoeveel letters twee woorden verschillen; boven de grens telt het niet. */
function afstand(a: string, b: string, grens: number): number {
  if (Math.abs(a.length - b.length) > grens) return grens + 1;
  let vorige = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const rij = [i];
    for (let j = 1; j <= b.length; j++) {
      rij[j] = Math.min(
        vorige[j] + 1,
        rij[j - 1] + 1,
        vorige[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    if (Math.min(...rij) > grens) return grens + 1;
    vorige = rij;
  }
  return vorige[b.length];
}

const woordenVan = (tekst: string) => tekst.match(/[\p{L}\p{N}]+/gu) ?? [];
const isWoordteken = (teken: string | undefined) =>
  teken !== undefined && /[\p{L}\p{N}]/u.test(teken);

/** 0: staat er niet, 1: midden in een woord, 2: begin van een woord, 3: heel woord. */
function past(tekst: string, term: string): number {
  let beste = 0;
  for (let plek = tekst.indexOf(term); plek !== -1; plek = tekst.indexOf(term, plek + 1)) {
    const begin = !isWoordteken(tekst[plek - 1]);
    const eind = !isWoordteken(tekst[plek + term.length]);
    beste = Math.max(beste, begin && eind ? 3 : begin ? 2 : 1);
    if (beste === 3) break;
  }
  return beste;
}

// Een heel woord telt veel zwaarder dan een stuk ervan: "beta" is eerder Lijst
// Bèta dan uitbetaling.
const WEEG = [0, 1, 6, 12];

/** Alle plekken waar een van de termen staat, zonder overlap. */
function plekken(tekst: string, termen: string[]): [number, number][] {
  const gevonden: [number, number][] = [];
  for (const term of termen) {
    for (
      let plek = tekst.indexOf(term);
      plek !== -1;
      plek = tekst.indexOf(term, plek + term.length)
    ) {
      gevonden.push([plek, plek + term.length]);
    }
  }
  gevonden.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const uit: [number, number][] = [];
  for (const deel of gevonden) {
    if (uit.length === 0 || deel[0] >= uit[uit.length - 1][1]) uit.push(deel);
  }
  return uit;
}

const FRAGMENTLENGTE = 220;

function maakFragmenten(tekst: string, termen: string[]): Fragment[] {
  const raak = plekken(normaliseer(tekst), termen);
  const eerste = raak[0]?.[0] ?? 0;
  let begin = Math.max(0, eerste - 70);
  if (begin > 0) {
    const spatie = tekst.indexOf(" ", begin);
    if (spatie !== -1 && spatie < eerste) begin = spatie + 1;
  }
  const eind = Math.min(tekst.length, begin + FRAGMENTLENGTE);

  const uit: Fragment[] = [];
  if (begin > 0) uit.push({ tekst: "… ", raak: false });
  let plek = begin;
  for (const [van, tot] of raak) {
    if (van < plek || tot > eind) continue;
    if (van > plek) uit.push({ tekst: tekst.slice(plek, van), raak: false });
    uit.push({ tekst: tekst.slice(van, tot), raak: true });
    plek = tot;
  }
  if (plek < eind) uit.push({ tekst: tekst.slice(plek, eind), raak: false });
  if (eind < tekst.length) uit.push({ tekst: " …", raak: false });
  return uit;
}

export function zoek(stukken: Zoekstuk[], vraag: string, maximum = 40): Treffer[] {
  const termen = [
    ...new Set(woordenVan(normaliseer(vraag.slice(0, 100))).filter((t) => t.length > 1)),
  ];
  if (termen.length === 0) return [];

  const klaar = stukken.map((stuk) => {
    const plat = zonderOpmaak(stuk.tekst);
    return {
      stuk,
      plat,
      titel: normaliseer(stuk.titel),
      kop: normaliseer(stuk.kop ?? ""),
      tekst: normaliseer(plat),
    };
  });

  // Staat een term nergens, dan zoeken we op woorden die er een of twee letters
  // naast zitten.
  const varianten = termen.map((term) => {
    const bestaat = klaar.some(
      (k) => past(k.titel, term) || past(k.kop, term) || past(k.tekst, term),
    );
    if (bestaat || term.length < 4) return [term];
    const grens = term.length >= 8 ? 2 : 1;
    const lijkt = new Map<string, number>();
    for (const k of klaar) {
      for (const woord of woordenVan(`${k.titel} ${k.kop} ${k.tekst}`)) {
        if (lijkt.has(woord)) continue;
        const verschil = afstand(term, woord, grens);
        if (verschil <= grens) lijkt.set(woord, verschil);
      }
    }
    if (lijkt.size === 0) return [term];
    return [...lijkt].sort((a, b) => a[1] - b[1]).slice(0, 5).map(([woord]) => woord);
  });

  const beoordeeld = klaar.map((k) => {
    let score = 0;
    let gevonden = 0;
    for (const mogelijk of varianten) {
      let beste = 0;
      for (const term of mogelijk) {
        beste = Math.max(
          beste,
          WEEG[past(k.titel, term)] * 4 + WEEG[past(k.kop, term)] * 2 + WEEG[past(k.tekst, term)],
        );
      }
      if (beste > 0) gevonden++;
      score += beste;
    }
    return { k, score, gevonden };
  });

  // Liefst alles wat je typte; staat dat nergens bij elkaar, dan een deel ervan.
  const alles = beoordeeld.filter((b) => b.gevonden === termen.length);
  const gekozen = alles.length > 0 ? alles : beoordeeld.filter((b) => b.gevonden > 0);

  return gekozen
    .sort((a, b) => b.gevonden - a.gevonden || b.score - a.score)
    .slice(0, maximum)
    .map(({ k }) => ({
      type: k.stuk.type,
      titel: k.stuk.titel,
      kop: k.stuk.kop,
      href: k.stuk.href,
      herkomst: k.stuk.herkomst,
      fragmenten: maakFragmenten(k.plat, varianten.flat()),
    }));
}
