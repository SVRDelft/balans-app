// Wat er in Koople kan staan. Eén plek: het formulier, de infobox, het zoeken, de
// import en de export lezen allemaal deze lijst. Een veld erbij is hier één regel.

export type Veldtype =
  /** Eén regel tekst. */
  | "regel"
  /** Een paar zinnen, met opmaak (Markdown). */
  | "tekst"
  /** De vrije tekst van een pagina, met koppen. Elke soort heeft er één: Over. */
  | "markdown"
  /** Eén punt per regel. */
  | "lijst"
  /** Eén stap per regel, met een vakje ervoor. */
  | "checklist"
  /** Titels van andere pagina's, één per regel; die worden links. */
  | "verwijzing"
  /** Een van een paar vaste waarden. */
  | "keuze"
  | "maanden"
  | "email"
  | "telefoon"
  | "url";

export type Waarde = string | string[];
export type Velden = Record<string, Waarde>;

export interface Veldsoort {
  sleutel: string;
  label: string;
  type: Veldtype;
  hulp?: string;
  /** Bij een verwijzing: de soort waar hij naar wijst, of "document". */
  doel?: string;
  /** Bij een keuze. */
  opties?: string[];
  /** Staat in de lijst per soort (twee of drie per soort). */
  inLijst?: boolean;
  /** Je kunt de lijst per soort hierop filteren. */
  filter?: boolean;
  /** Korter label boven het filter. */
  filterLabel?: string;
  /** Staat bovenaan de pagina, als inleiding, vóór Over. */
  inleiding?: boolean;
}

export interface Soort {
  sleutel: string;
  /** Staat in het adres: /koople/<pad>. */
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

/** Wat er in oude kaartjes stond als de inloggegevens in de kluis zaten. */
export const OUDE_KLUISTEKST = "Gedeelde wachtwoordkluis van het bestuur";

const OVER: Veldsoort = {
  sleutel: "over",
  label: "Over",
  type: "markdown",
  hulp: "Alles wat niet in een vast veld past. Koppen met ##, lijstjes met -, vet met **tekst**. Een link naar een andere pagina: [[Titel]].",
};

const TAGS: Veldsoort = {
  sleutel: "tags",
  label: "Categorieën",
  type: "lijst",
  hulp: "Eén per regel, bijvoorbeeld wissel, geld, TU of tradities. Dezelfde categorie bij verschillende soorten bundelt ze.",
};

const metVasteVelden = (velden: Veldsoort[]) => [OVER, ...velden, TAGS];

export const SOORTEN: Soort[] = [
  {
    sleutel: "persoon",
    pad: "personen",
    meervoud: "Personen",
    enkelvoud: "persoon",
    titelLabel: "Naam",
    uitleg: "Wie is wie, en waarvoor je bij iemand moet zijn. Besturen wisselen elk jaar; let op de datum.",
    velden: metVasteVelden([
      { sleutel: "functie", label: "Functie", type: "regel", inLijst: true },
      { sleutel: "organisatie", label: "Organisatie", type: "regel", inLijst: true, filter: true },
      { sleutel: "status", label: "Status", type: "keuze", opties: ["actief", "vertrokken", "check"], filter: true, hulp: "Check: niet zeker of dit nog klopt." },
      { sleutel: "email", label: "E-mail", type: "email", inLijst: true },
      { sleutel: "email2", label: "Tweede e-mail", type: "email", hulp: "Bijvoorbeeld een functieadres." },
      { sleutel: "telMobiel", label: "Telefoon mobiel", type: "telefoon", hulp: "Ook 06-nummers. Alleen cijfers, spaties en + - ( )." },
      { sleutel: "telVast", label: "Telefoon vast", type: "telefoon" },
      { sleutel: "adres", label: "Kantoor of adres", type: "regel" },
      { sleutel: "bereikbaarheid", label: "Bereikbaarheid", type: "regel", hulp: "Werkdagen, taal." },
      { sleutel: "sinds", label: "Sinds", type: "regel" },
      { sleutel: "waarvoor", label: "Waarvoor benader je deze persoon", type: "lijst", hulp: "Eén onderwerp per regel.", filter: true, filterLabel: "Onderwerp" },
      { sleutel: "tips", label: "Tips voor contact", type: "lijst", hulp: "Eén tip per regel." },
      { sleutel: "overleggen", label: "Overleggen", type: "verwijzing", doel: "overleg" },
      { sleutel: "portefeuilles", label: "Portefeuilles", type: "verwijzing", doel: "portefeuille" },
      { sleutel: "accounts", label: "Accounts", type: "verwijzing", doel: "account" },
    ]),
  },
  {
    sleutel: "portefeuille",
    pad: "portefeuilles",
    meervoud: "Portefeuilles",
    enkelvoud: "portefeuille",
    titelLabel: "Functie",
    uitleg: "Per functie: taken, vaste vergaderingen, deadlines en contacten.",
    velden: metVasteVelden([
      { sleutel: "samenvatting", label: "Samenvatting", type: "tekst", inLijst: true, inleiding: true },
      { sleutel: "taken", label: "Taken", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "vergaderingen", label: "Vaste vergaderingen", type: "verwijzing", doel: "overleg" },
      { sleutel: "deadlines", label: "Deadlines", type: "verwijzing", doel: "kalender" },
      { sleutel: "contacten", label: "Contacten", type: "verwijzing", doel: "persoon" },
      { sleutel: "hoofdstukken", label: "Hoofdstukken", type: "verwijzing", doel: "document" },
    ]),
  },
  {
    sleutel: "kalender",
    pad: "jaarkalender",
    meervoud: "Jaarkalender",
    enkelvoud: "jaarmoment",
    titelLabel: "Wat",
    uitleg: "Wat er elk jaar terugkomt, per maand.",
    velden: metVasteVelden([
      { sleutel: "maanden", label: "Maanden", type: "maanden", hulp: "Niets aangevinkt: door het jaar heen.", inLijst: true },
      { sleutel: "wanneer", label: "Wanneer precies", type: "regel", inLijst: true },
      { sleutel: "data", label: "Datum per jaar", type: "lijst", hulp: "Eén per regel, bijvoorbeeld 2026: 16 dec." },
      { sleutel: "deadline", label: "Deadline", type: "regel" },
      { sleutel: "wie", label: "Wie", type: "verwijzing", doel: "portefeuille", inLijst: true },
      { sleutel: "stappen", label: "Stappen", type: "checklist", hulp: "Eén stap per regel." },
      { sleutel: "contactpersonen", label: "Contactpersonen", type: "verwijzing", doel: "persoon" },
    ]),
  },
  {
    sleutel: "overleg",
    pad: "overleggen",
    meervoud: "Overleggen",
    enkelvoud: "overleg",
    titelLabel: "Overleg",
    uitleg: "Alle terugkerende overleggen: hoe vaak, met wie, en wie er namens de SVR gaat.",
    velden: metVasteVelden([
      { sleutel: "frequentie", label: "Hoe vaak", type: "regel", inLijst: true },
      { sleutel: "dagTijd", label: "Dag en tijd", type: "regel" },
      { sleutel: "locatie", label: "Locatie", type: "regel" },
      { sleutel: "voorzitter", label: "Voorzitter", type: "regel" },
      { sleutel: "notulist", label: "Notulist", type: "regel" },
      { sleutel: "namens", label: "Namens de SVR", type: "regel", inLijst: true },
      { sleutel: "taal", label: "Taal", type: "regel" },
      { sleutel: "dresscode", label: "Dresscode", type: "regel" },
      { sleutel: "sinds", label: "Sinds wanneer", type: "regel" },
      { sleutel: "deelnemers", label: "Deelnemers", type: "tekst" },
      { sleutel: "doel", label: "Doel", type: "tekst", inleiding: true },
      { sleutel: "agendapunten", label: "Vaste agendapunten", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "tips", label: "Tips", type: "lijst", hulp: "Eén per regel." },
      { sleutel: "contactpersonen", label: "Contactpersonen", type: "verwijzing", doel: "persoon" },
    ]),
  },
  {
    sleutel: "traditie",
    pad: "tradities",
    meervoud: "Tradities",
    enkelvoud: "traditie",
    titelLabel: "Traditie",
    uitleg: "Gebruiken, regels en rollen die nergens anders staan uitgelegd.",
    velden: metVasteVelden([
      { sleutel: "categorie", label: "Categorie", type: "regel", inLijst: true, filter: true },
      { sleutel: "wanneer", label: "Wanneer", type: "regel", inLijst: true },
      { sleutel: "herkomst", label: "Herkomst", type: "regel", hulp: "Bijvoorbeeld: sinds DB 59." },
      { sleutel: "status", label: "Status", type: "keuze", opties: ["actief", "afgeschaft"], filter: true },
      { sleutel: "wat", label: "Wat", type: "tekst", inleiding: true },
      { sleutel: "regels", label: "Regels", type: "lijst", hulp: "Eén per regel." },
    ]),
  },
  {
    sleutel: "account",
    pad: "accounts",
    meervoud: "Accounts",
    enkelvoud: "account",
    titelLabel: "Account",
    uitleg: "Welke accounts er zijn en wat er bij de wissel moet gebeuren. De inloggegevens zelf staan in de kluis.",
    velden: metVasteVelden([
      { sleutel: "website", label: "Website", type: "url", inLijst: true },
      { sleutel: "waar", label: "Waar", type: "regel", hulp: "Als er geen adres is, bijvoorbeeld: Plesk → Databases." },
      { sleutel: "beheerder", label: "Wie beheert het", type: "regel", inLijst: true },
      { sleutel: "waarvoor", label: "Waarvoor", type: "tekst", inleiding: true },
      { sleutel: "bijWissel", label: "Bij de wissel", type: "checklist", hulp: "Eén stap per regel." },
    ]),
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

export const isLijsttype = (type: Veldtype) =>
  type === "lijst" || type === "checklist" || type === "verwijzing" || type === "maanden";

/** "[[SVR]]" of "SVR" wordt "SVR": wie de haken meetypt, bedoelt hetzelfde. */
const zonderHaken = (regel: string) => regel.replace(/^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/, "$1").trim();

/** Houdt alleen over wat bij deze soort hoort, in de goede vorm. */
export function schoonVelden(soort: Soort, ruw: unknown): Velden {
  const bron = ruw && typeof ruw === "object" ? (ruw as Record<string, unknown>) : {};
  const uit: Velden = {};
  for (const veld of soort.velden) {
    const waarde = bron[veld.sleutel];
    if (isLijsttype(veld.type)) {
      const ruweLijst = Array.isArray(waarde)
        ? waarde
        : typeof waarde === "string"
          ? waarde.split(/\r?\n/)
          : [];
      let lijst = ruweLijst.map((regel) => String(regel).trim()).filter(Boolean);
      if (veld.type === "maanden") lijst = lijst.filter((m) => /^([1-9]|1[0-2])$/.test(m));
      if (veld.type === "verwijzing") lijst = [...new Set(lijst.map(zonderHaken).filter(Boolean))];
      if (veld.type === "checklist") lijst = lijst.map((regel) => regel.replace(/^\[[ xX]?\]\s*/, ""));
      uit[veld.sleutel] = lijst;
    } else if (typeof waarde !== "string") {
      uit[veld.sleutel] = "";
    } else if (veld.type === "markdown" || veld.type === "tekst") {
      uit[veld.sleutel] = waarde.replace(/\r\n/g, "\n").trim();
    } else if (veld.type === "keuze") {
      const schoon = waarde.trim().toLowerCase();
      uit[veld.sleutel] = veld.opties?.includes(schoon) ? schoon : "";
    } else if (veld.type === "url") {
      // Alleen http(s): een link met javascript: of iets anders wordt een gewoon adres.
      const schoon = waarde.trim().replace(/\s+/g, "");
      uit[veld.sleutel] = !schoon ? "" : /^https?:\/\//i.test(schoon) ? schoon : `https://${schoon.replace(/^[a-z]+:\/*/i, "")}`;
    } else {
      uit[veld.sleutel] = waarde.replace(/\s+/g, " ").trim();
    }
  }
  return uit;
}

export const isLeeg = (waarde: Waarde | undefined) =>
  waarde === undefined || (Array.isArray(waarde) ? waarde.length === 0 : waarde === "");
