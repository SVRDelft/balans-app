import { OUDE_KLUISTEKST, schoonVelden, type Soort, type Velden } from "./soorten";
import { vindTelefoonnummers } from "./telefoon";
import { maakSlug } from "./tekst";

// De kennisbank van december 2026 had per kaartje een paar velden en een groot
// veld "Notities" of "Uitleg". Koople heeft vaste velden per soort plus Over.
// Deze omzetting doet dat in één keer, en is veilig om vaker te draaien: een
// kaartje dat al omgezet is, verandert niet meer.
//
// De regel is: niets weggooien. Wat nergens past, komt onderaan in Over.

/** Zoekt bij een soort een bestaande titel; geeft de titel zoals hij gespeld is. */
export type Titelzoeker = (doel: string, titel: string) => string | undefined;

export interface Omzetting {
  velden: Velden;
  /** In gewone taal wat er verandert; leeg als er niets verandert. */
  wijzigingen: string[];
}

/** Oude sleutel → nieuwe sleutel, per soort. */
const HERNOEMD: Record<string, Record<string, string>> = {
  persoon: { rol: "functie", onderwerpen: "waarvoor" },
  kalender: { periode: "wanneer" },
  overleg: { wie: "deelnemers" },
};

/** Oude vrije tekstvelden die naar Over gaan. */
const NAAR_OVER = ["notities", "uitleg"];

/** Verwijzingen die in de oude versie gewone regels waren. */
const OUDE_REGELS: Record<string, string[]> = {
  portefeuille: ["vergaderingen", "deadlines"],
  kalender: ["wie"],
};

const isLeeg = (waarde: unknown) =>
  waarde === undefined || waarde === null || (Array.isArray(waarde) ? waarde.length === 0 : String(waarde).trim() === "");

const alsTekst = (waarde: unknown) =>
  Array.isArray(waarde) ? waarde.map(String).join("\n") : String(waarde ?? "");

const alsLijst = (waarde: unknown): string[] =>
  (Array.isArray(waarde) ? waarde.map(String) : String(waarde ?? "").split(/\r?\n/))
    .map((regel) => regel.trim())
    .filter(Boolean);

/** "SVR (±10× per jaar)" → "SVR": de kern van een regel, om een titel te vinden. */
function kernVan(regel: string): string[] {
  const zonderHaakjes = regel.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return [regel, zonderHaakjes].filter((kern, i, alle) => kern && alle.indexOf(kern) === i);
}

function lijstblok(kop: string, regels: string[]): string {
  return `**${kop}**\n\n${regels.map((regel) => `- ${regel}`).join("\n")}`;
}

/**
 * Zet ruwe velden (oud of nieuw) om naar de velden van Koople. Zonder
 * titelzoeker blijven regels in een verwijzingsveld staan zoals ze staan; met
 * titelzoeker gaat wat geen pagina is naar Over.
 */
export function zetOm(soort: Soort, ruw: unknown, zoekTitel?: Titelzoeker): Omzetting {
  const bron: Record<string, unknown> =
    ruw && typeof ruw === "object" && !Array.isArray(ruw) ? { ...(ruw as Record<string, unknown>) } : {};
  const wijzigingen: string[] = [];
  const bekend = new Set(soort.velden.map((veld) => veld.sleutel));
  const label = (sleutel: string) => soort.velden.find((veld) => veld.sleutel === sleutel)?.label ?? sleutel;
  const overDelen: string[] = [];

  // 1. Hernoemde velden.
  for (const [oud, nieuw] of Object.entries(HERNOEMD[soort.sleutel] ?? {})) {
    if (!(oud in bron) || bekend.has(oud)) continue;
    const waarde = bron[oud];
    delete bron[oud];
    if (isLeeg(waarde)) continue;
    if (isLeeg(bron[nieuw])) {
      bron[nieuw] = waarde;
      wijzigingen.push(`${oud} → ${label(nieuw)}`);
    } else {
      overDelen.push(`**${oud}:** ${alsTekst(waarde)}`);
      wijzigingen.push(`${oud} → Over (${label(nieuw)} was al ingevuld)`);
    }
  }

  // 2. Notities en uitleg gaan naar Over; bij personen eerst de nummers eruit.
  for (const oud of NAAR_OVER) {
    if (!(oud in bron) || bekend.has(oud)) continue;
    let tekst = alsTekst(bron[oud]).trim();
    delete bron[oud];
    if (!tekst) continue;
    if (soort.sleutel === "persoon") {
      for (const nummer of vindTelefoonnummers(tekst)) {
        const veld = nummer.mobiel ? "telMobiel" : "telVast";
        if (!isLeeg(bron[veld])) continue;
        bron[veld] = nummer.nummer;
        tekst = tekst.replace(nummer.metLabel, " ").replace(/[ \t]{2,}/g, " ").replace(/\s+([.,;])/g, "$1").trim();
        wijzigingen.push(`nummer uit ${oud} → ${label(veld)}`);
      }
    }
    if (tekst) {
      overDelen.unshift(tekst);
      wijzigingen.push(`${oud} → Over`);
    }
  }

  // 3. Accounts: een adres wordt Website, de oude regel over de kluis vervalt.
  if (soort.sleutel === "account") {
    if ("inloggegevens" in bron) {
      const tekst = alsTekst(bron.inloggegevens).trim();
      delete bron.inloggegevens;
      if (tekst && tekst !== OUDE_KLUISTEKST) {
        overDelen.push(`**Inloggegevens:** ${tekst}`);
        wijzigingen.push("inloggegevens → Over");
      } else if (tekst) {
        wijzigingen.push("inloggegevens: staat voortaan in de kluis");
      }
    }
    const waar = alsTekst(bron.waar).trim();
    if (isLeeg(bron.website) && /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(waar)) {
      bron.website = /^https?:\/\//i.test(waar) ? waar : `https://${waar}`;
      bron.waar = "";
      wijzigingen.push("waar → Website");
    }
  }

  // 4. Oude regels die nu verwijzingen zijn: wat een pagina is, blijft; de rest
  //    gaat naar Over. Zonder titelzoeker kunnen we dat niet weten.
  if (zoekTitel) {
    for (const sleutel of OUDE_REGELS[soort.sleutel] ?? []) {
      const veld = soort.velden.find((v) => v.sleutel === sleutel);
      if (!veld?.doel || isLeeg(bron[sleutel])) continue;
      const verwijzingen: string[] = [];
      const overgebleven: string[] = [];
      for (const regel of alsLijst(bron[sleutel])) {
        const titel = kernVan(regel).map((kern) => zoekTitel(veld.doel!, kern)).find(Boolean);
        if (titel) verwijzingen.push(titel);
        // Stond er meer dan de titel, dan bewaren we de hele regel ook in Over.
        if (!titel || titel !== regel) overgebleven.push(regel);
      }
      if (overgebleven.length === 0 && verwijzingen.join("\n") === alsLijst(bron[sleutel]).join("\n")) continue;
      bron[sleutel] = verwijzingen;
      if (overgebleven.length > 0) {
        overDelen.push(lijstblok(veld.label, overgebleven));
        wijzigingen.push(`${veld.label}: ${overgebleven.length} regel(s) naar Over`);
      }
      if (verwijzingen.length > 0) wijzigingen.push(`${veld.label}: ${verwijzingen.length} link(s)`);
    }
  }

  // 5. Velden die deze soort niet kent: niet weggooien, maar onderaan in Over.
  for (const [sleutel, waarde] of Object.entries(bron)) {
    if (bekend.has(sleutel)) continue;
    if (!isLeeg(waarde)) {
      overDelen.push(`**${sleutel}:** ${alsTekst(waarde)}`);
      wijzigingen.push(`${sleutel} → Over`);
    }
    delete bron[sleutel];
  }

  if (overDelen.length > 0) {
    bron.over = [alsTekst(bron.over).trim(), ...overDelen].filter(Boolean).join("\n\n");
  }
  return { velden: schoonVelden(soort, bron), wijzigingen };
}

export const leesVelden = (soort: Soort, json: string): Velden => {
  let ruw: unknown = {};
  try {
    ruw = JSON.parse(json);
  } catch {
    // Kapotte JSON: dan maar leeg, de vorige versie staat in de geschiedenis.
  }
  return zetOm(soort, ruw).velden;
};

/** Woorden die al een vaste pagina zijn onder /koople/<soort>/. */
const GERESERVEERD = new Set(["nieuw"]);

/** Een adres uit de titel dat nog niet bestaat. */
export function uniekeSlug(titel: string, bestaat: (slug: string) => boolean, reserve = "pagina"): string {
  const basis = maakSlug(titel).slice(0, 70) || reserve;
  let slug = basis;
  for (let n = 2; bestaat(slug) || GERESERVEERD.has(slug); n++) slug = `${basis}-${n}`;
  return slug;
}

export interface Kennisrij {
  id: string;
  soort: string;
  titel: string;
  slug: string;
  velden: string;
}

export interface Omzetplan {
  id: string;
  soort: string;
  titel: string;
  slug: string;
  /** Alleen als het adres verandert (nu nog het id). */
  nieuweSlug?: string;
  velden: Velden;
  wijzigingen: string[];
  /** Woorden uit de oude velden die nergens meer staan; hoort leeg te zijn. */
  verloren: string[];
}

const woorden = (tekst: string) =>
  new Set((normaliseerVoorVergelijk(tekst).match(/[\p{L}\p{N}]{3,}/gu) ?? []));

function normaliseerVoorVergelijk(tekst: string): string {
  return tekst.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Wat de omzetting met alle kaartjes doet, zonder iets op te slaan. Dezelfde
 * uitkomst gebruikt de droge run én het echte omzetten.
 */
export function planOmzetting(rijen: Kennisrij[], documenttitels: string[], soortVanSleutel: (s: string) => Soort | undefined): Omzetplan[] {
  const norm = (tekst: string) => normaliseerVoorVergelijk(tekst).replace(/\s+/g, " ").trim();
  const titels = new Map<string, Map<string, string>>();
  const zet = (doel: string, titel: string) => {
    if (!titels.has(doel)) titels.set(doel, new Map());
    titels.get(doel)!.set(norm(titel), titel);
  };
  for (const rij of rijen) zet(rij.soort, rij.titel);
  for (const titel of documenttitels) zet("document", titel);
  const zoekTitel: Titelzoeker = (doel, titel) => titels.get(doel)?.get(norm(titel));

  const slugs = new Map<string, Set<string>>();
  for (const rij of rijen) {
    if (rij.slug !== rij.id) {
      if (!slugs.has(rij.soort)) slugs.set(rij.soort, new Set());
      slugs.get(rij.soort)!.add(rij.slug);
    }
  }

  return rijen.flatMap((rij) => {
    const soort = soortVanSleutel(rij.soort);
    if (!soort) return [];
    let ruw: unknown = {};
    try {
      ruw = JSON.parse(rij.velden);
    } catch {
      // Kapotte JSON laten we staan; dat is niet aan de omzetting.
      return [];
    }
    const { velden, wijzigingen } = zetOm(soort, ruw, zoekTitel);

    let nieuweSlug: string | undefined;
    if (rij.slug === rij.id || !rij.slug) {
      const bezet = slugs.get(rij.soort) ?? new Set<string>();
      nieuweSlug = uniekeSlug(rij.titel, (slug) => bezet.has(slug), soort.enkelvoud);
      bezet.add(nieuweSlug);
      slugs.set(rij.soort, bezet);
      wijzigingen.push(`adres → ${nieuweSlug}`);
    }

    // Controle: elk woord van vroeger staat er nog, ergens.
    const nu = woorden(JSON.stringify(velden));
    // De oude regel "in de kluis" vervalt bewust; de rest moet er nog staan.
    const vroeger = Object.values(ruw as Record<string, unknown>).flat().join(" ").replace(OUDE_KLUISTEKST, " ");
    const verloren = [...woorden(vroeger)].filter(
      (woord) => !nu.has(woord),
    );
    return [{ id: rij.id, soort: rij.soort, titel: rij.titel, slug: nieuweSlug ?? rij.slug, nieuweSlug, velden, wijzigingen, verloren }];
  });
}
