// Wat er in de kennisbank kan staan. Eén plek: het formulier, de kaartjes, het
// zoeken en de import lezen allemaal deze lijst. Een veld erbij is hier één regel.

export type Veldtype = "regel" | "tekst" | "lijst" | "maanden";
export type Waarde = string | string[];
export type Velden = Record<string, Waarde>;

export interface Veldsoort {
  sleutel: string;
  label: string;
  type: Veldtype;
  hulp?: string;
}

export interface Soort {
  sleutel: string;
  /** Staat in het adres: /kennisbank/<pad>. */
  pad: string;
  meervoud: string;
  enkelvoud: string;
  titelLabel: string;
  uitleg: string;
  velden: Veldsoort[];
}

export const MAANDEN = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december",
];

export const KLUIS = "Gedeelde wachtwoordkluis van het bestuur";

export const SOORTEN: Soort[] = [
  {
    sleutel: "persoon",
    pad: "personen",
    meervoud: "Personen",
    enkelvoud: "persoon",
    titelLabel: "Naam",
    uitleg: "Wie is wie, en waarvoor je bij iemand moet zijn. Besturen wisselen elk jaar; let op de datum.",
    velden: [
      { sleutel: "rol", label: "Rol", type: "regel" },
      { sleutel: "organisatie", label: "Organisatie", type: "regel" },
      { sleutel: "email", label: "E-mail", type: "regel" },
      { sleutel: "onderwerpen", label: "Onderwerpen", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "notities", label: "Notities", type: "tekst", hulp: "Een paar zinnen. Geen mobiele nummers en geen persoonlijke opmerkingen." },
    ],
  },
  {
    sleutel: "portefeuille",
    pad: "portefeuilles",
    meervoud: "Portefeuilles",
    enkelvoud: "portefeuille",
    titelLabel: "Functie",
    uitleg: "Per functie: taken, vaste vergaderingen, deadlines en contacten.",
    velden: [
      { sleutel: "samenvatting", label: "Kort", type: "tekst" },
      { sleutel: "taken", label: "Taken", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "vergaderingen", label: "Vaste vergaderingen", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "deadlines", label: "Deadlines", type: "lijst", hulp: "Eén per regel, bijvoorbeeld: Januari: annual report." },
      { sleutel: "contacten", label: "Contactpersonen", type: "lijst", hulp: "Eén naam per regel, zoals bij Personen; dan wordt het een link." },
      { sleutel: "hoofdstukken", label: "Hoofdstukken", type: "lijst", hulp: "Eén titel per regel, zoals bij Documenten; dan wordt het een link." },
    ],
  },
  {
    sleutel: "kalender",
    pad: "jaarkalender",
    meervoud: "Jaarkalender",
    enkelvoud: "jaarmoment",
    titelLabel: "Wat",
    uitleg: "Wat er elk jaar terugkomt, per maand.",
    velden: [
      { sleutel: "maanden", label: "Maanden", type: "maanden", hulp: "Niets aangevinkt: door het jaar heen." },
      { sleutel: "periode", label: "Wanneer precies", type: "regel" },
      { sleutel: "wie", label: "Wie", type: "regel" },
      { sleutel: "uitleg", label: "Uitleg", type: "tekst" },
    ],
  },
  {
    sleutel: "overleg",
    pad: "overleggen",
    meervoud: "Overleggen",
    enkelvoud: "overleg",
    titelLabel: "Overleg",
    uitleg: "Alle terugkerende overleggen: hoe vaak, met wie, en wie er namens de SVR gaat.",
    velden: [
      { sleutel: "frequentie", label: "Hoe vaak", type: "regel" },
      { sleutel: "wie", label: "Met wie", type: "tekst" },
      { sleutel: "namens", label: "Namens de SVR", type: "regel" },
      { sleutel: "uitleg", label: "Uitleg", type: "tekst" },
    ],
  },
  {
    sleutel: "traditie",
    pad: "tradities",
    meervoud: "Tradities",
    enkelvoud: "traditie",
    titelLabel: "Traditie",
    uitleg: "Gebruiken, regels en rollen die nergens anders staan uitgelegd.",
    velden: [
      { sleutel: "categorie", label: "Categorie", type: "regel" },
      { sleutel: "uitleg", label: "Uitleg", type: "tekst" },
    ],
  },
  {
    sleutel: "account",
    pad: "accounts",
    meervoud: "Accounts",
    enkelvoud: "account",
    titelLabel: "Account",
    uitleg: "Welke accounts er zijn en wat er bij de wissel moet gebeuren. Hier staan nooit wachtwoorden of codes.",
    velden: [
      { sleutel: "waar", label: "Waar", type: "regel" },
      { sleutel: "waarvoor", label: "Waarvoor", type: "tekst" },
      { sleutel: "bijWissel", label: "Bij de wissel", type: "tekst" },
      { sleutel: "inloggegevens", label: "Waar staan de inloggegevens", type: "regel" },
    ],
  },
];

export const soortVan = (sleutel: string) => SOORTEN.find((s) => s.sleutel === sleutel);
export const soortVanPad = (pad: string) => SOORTEN.find((s) => s.pad === pad);

export const tekstVan = (velden: Velden, sleutel: string): string => {
  const waarde = velden[sleutel];
  return Array.isArray(waarde) ? waarde.join(", ") : (waarde ?? "");
};

export const lijstVan = (velden: Velden, sleutel: string): string[] => {
  const waarde = velden[sleutel];
  return Array.isArray(waarde) ? waarde : waarde ? [waarde] : [];
};

/** Houdt alleen over wat bij deze soort hoort, in de goede vorm. */
export function schoonVelden(soort: Soort, ruw: unknown): Velden {
  const bron = ruw && typeof ruw === "object" ? (ruw as Record<string, unknown>) : {};
  const uit: Velden = {};
  for (const veld of soort.velden) {
    const waarde = bron[veld.sleutel];
    if (veld.type === "lijst" || veld.type === "maanden") {
      const ruweLijst = Array.isArray(waarde)
        ? waarde
        : typeof waarde === "string"
          ? waarde.split(/\r?\n/)
          : [];
      const lijst = ruweLijst.map((regel) => String(regel).trim()).filter(Boolean);
      uit[veld.sleutel] =
        veld.type === "maanden" ? lijst.filter((m) => /^([1-9]|1[0-2])$/.test(m)) : lijst;
    } else {
      uit[veld.sleutel] = typeof waarde === "string" ? waarde.trim() : "";
    }
  }
  return uit;
}

export function leesVelden(soort: Soort, json: string): Velden {
  try {
    return schoonVelden(soort, JSON.parse(json));
  } catch {
    return schoonVelden(soort, {});
  }
}
