import { describe, expect, it } from "vitest";

import { vindGeheim } from "./geheimen";
import { heeftMobielNummer, isGeldigTelefoonnummer, telLink } from "./telefoon";
import { controleerItem, leesImport } from "./import";
import { SOORTEN, schoonVelden, soortVan } from "./soorten";
import { documentAdres, knipOpKoppen, koppenVan, maakSlug, normaliseer, zonderOpmaak } from "./tekst";
import { zoek, type Zoekstuk } from "./zoeken";

const stuk = (titel: string, tekst: string, kop?: string): Zoekstuk => ({
  type: "Document", titel, tekst, kop, href: `/${titel}`,
});

describe("zoeken", () => {
  const stukken = [
    stuk("Begroting", "- **Vaste posten:** herdenkingskrans en kerstkaarten."),
    stuk("Vice-rector", "Sinds 2025 is dat Hans Voorbeeldoorn."),
    stuk("Turfjes", "PS houdt ze bij."),
    stuk("Vergaderingen", "De turfjes-update komt na de streep.", "Tradities"),
    stuk("Lijst Bèta", "Informant, net als ORAS."),
  ];
  const titels = (vraag: string) => zoek(stukken, vraag).map((treffer) => treffer.titel);

  it("vindt een woord midden in een samenstelling", () => {
    expect(titels("krans")).toEqual(["Begroting"]);
  });
  it("is ongevoelig voor hoofdletters en accenten", () => {
    expect(titels("BETA")).toEqual(["Lijst Bèta"]);
    expect(titels("bèta")).toEqual(["Lijst Bèta"]);
  });
  it("zet een heel woord boven een stuk van een woord", () => {
    const meer = [...stukken, stuk("Uitbetaling van de uitbetaling", "uitbetaling", "Uitbetaling")];
    expect(zoek(meer, "beta")[0].titel).toBe("Lijst Bèta");
  });
  it("verdraagt een typefout", () => {
    expect(titels("Voorbeldoorn")).toEqual(["Vice-rector"]);
  });
  it("zet een treffer in de titel vóór een in de tekst", () => {
    expect(titels("turf")).toEqual(["Turfjes", "Vergaderingen"]);
  });
  it("wil alle woorden bij elkaar, en anders een deel", () => {
    expect(titels("turfjes streep")).toEqual(["Vergaderingen"]);
    expect(titels("krans oras").sort()).toEqual(["Begroting", "Lijst Bèta"]);
  });
  it("markeert precies wat gevonden is", () => {
    const [treffer] = zoek(stukken, "beta");
    expect(zoek(stukken, "voorbeeldoorn")[0].fragmenten.find((f) => f.raak)?.tekst).toBe("Voorbeeldoorn");
    expect(treffer.fragmenten.map((f) => f.tekst).join("")).toBe("Informant, net als ORAS.");
  });
  it("geeft niets bij een lege vraag of onzin", () => {
    expect(titels("")).toEqual([]);
    expect(titels("%%")).toEqual([]);
    expect(titels("xqzwvbnm")).toEqual([]);
  });
});

describe("tekst", () => {
  it("normaliseert zonder de lengte te veranderen", () => {
    for (const tekst of ["Bèta – ß İ é", "Ünïcode 🎂 taart"]) {
      expect(normaliseer(tekst)).toHaveLength(tekst.length);
    }
  });
  it("geeft dubbele kopjes een eigen id en slaat code over", () => {
    const koppen = koppenVan("## Één\ntekst\n```\n## geen kop\n```\n## Één\n### Twee");
    expect(koppen.map((k) => k.id)).toEqual(["een", "een-2", "twee"]);
  });
  it("houdt de tekst vóór het eerste kopje", () => {
    expect(knipOpKoppen("begin\n## Kop\nrest")).toHaveLength(2);
  });
  it("maakt een verwijzing die bij het kopje past", () => {
    const kop = "Wat nog open staat (stand nov 2026)";
    expect(documentAdres("x", kop)).toBe(`/koople/documenten/x#${koppenVan(`### ${kop}`)[0].id}`);
    expect(documentAdres("x")).toBe("/koople/documenten/x");
    expect(maakSlug("Dé DDB!")).toBe("de-ddb");
  });
  it("haalt opmaak weg", () => {
    expect(zonderOpmaak("- **vet** en [link](https://x.nl)\n| a | b |\n| --- | --- |")).toContain("vet en link");
  });
});

describe("geen geheimen", () => {
  it.each([
    ["een IBAN", "Rekening NL91 ABNA 0417 1643 00"],
    ["een IBAN", "DE89370400440532013000"],
    ["een wachtwoord of code", "Wachtwoord: hoi123"],
    ["een pincode", "de pincode is 1234"],
    ["een BSN", "BSN: 111222333"],
  ])("herkent %s", (soort, tekst) => {
    expect(vindGeheim(tekst)).toBe(soort);
  });
  it.each([
    "Wachtwoord veranderen; verloopt via TU-regels",
    "Pas, pincode en activatiecode komen in drie aparte brieven, tot 5 werkdagen",
    "met het BSN duidelijk zichtbaar",
    "KvK 41145076 en factuur SVR62-2026-0001",
    "IBAN, btw-nummer (als je dat hebt)",
  ])("laat uitleg gewoon toe: %s", (tekst) => {
    expect(vindGeheim(tekst)).toBeUndefined();
  });
  it("herkent mobiele nummers, maar geen algemene", () => {
    for (const nummer of ["0612345678", "06 12 34 56 78", "+31 6 12345678", "+31(0)612345678", "06-12345678"]) {
      expect(heeftMobielNummer(nummer), nummer).toBe(true);
    }
    for (const nummer of ["088 - 226 26 26", "0800 - 024 07 21", "14015"]) {
      expect(heeftMobielNummer(nummer), nummer).toBe(false);
    }
  });
});

describe("kaartjes en import", () => {
  it("houdt alleen velden van de soort over", () => {
    const kalender = soortVan("kalender")!;
    expect(schoonVelden(kalender, { maanden: ["1", "13", "x"], vreemd: "weg", wie: " [[Ik]] " })).toMatchObject({
      maanden: ["1"], wanneer: "", wie: ["Ik"], over: "", tags: [],
    });
    expect(schoonVelden(kalender, {})).not.toHaveProperty("vreemd");
  });
  it("heeft unieke sleutels en paden die niet botsen met vaste pagina's", () => {
    const paden = SOORTEN.map((soort) => soort.pad);
    expect(new Set(paden).size).toBe(paden.length);
    expect(paden).not.toContain("documenten");
    expect(paden).not.toContain("geschiedenis");
  });
  it("weigert mobiele nummers en kapotte adressen bij personen", () => {
    expect(controleerItem("persoon", "A", { over: "bel 0612345678" })).toMatch(/veld Telefoon/);
    expect(controleerItem("persoon", "A", { email: "geen adres" })).toMatch(/e-mail/);
    expect(controleerItem("persoon", "A", { email: "a@b.nl" })).toBeUndefined();
  });
  const bestand = (inhoud: string) =>
    JSON.stringify({ documenten: [{ slug: "a", titel: "A", groep: "G", inhoud }], items: [] });
  it("leest een goed bestand en weigert de rest", () => {
    expect(leesImport(bestand("tekst")).documenten[0]).toMatchObject({ volgorde: 0, bron: "" });
    expect(() => leesImport("{")).toThrow(/JSON/);
    expect(() => leesImport(bestand("wachtwoord: geheim1"))).toThrow(/wachtwoord of code/);
    expect(() =>
      leesImport(JSON.stringify({ documenten: [], items: [{ soort: "onzin", titel: "x", velden: {} }] })),
    ).toThrow(/onbekende soort/);
  });
});

describe("telefoonnummers", () => {
  it("mogen in de telefoonvelden, ook 06-nummers", () => {
    for (const nummer of ["06 12345678", "+31 6 12345678", "+31 (0)15 278 1234", "015-2781234", ""]) {
      expect(isGeldigTelefoonnummer(nummer), nummer).toBe(true);
    }
    for (const nummer of ["1234567", "06 1234567a", "0612345678901234567890", "tel: 0612345678", "--------"]) {
      expect(isGeldigTelefoonnummer(nummer), nummer).toBe(false);
    }
    expect(
      controleerItem("persoon", "Jan Voorbeeld", { telMobiel: "06 12345678", telVast: "015 278 1234", email: "jan@voorbeeld.nl" }),
    ).toBeUndefined();
    expect(controleerItem("persoon", "Jan", { telMobiel: "bel me" })).toMatch(/^Telefoon mobiel: alleen cijfers/);
  });

  it("worden buiten de telefoonvelden tegengehouden", () => {
    expect(controleerItem("persoon", "Jan", { over: "Mobiel: 06 12345678" })).toBe("Zet telefoonnummers in het veld Telefoon.");
    expect(controleerItem("persoon", "Jan", { tips: ["App naar 0612345678"] })).toMatch(/veld Telefoon/);
    expect(controleerItem("persoon", "Jan 0612345678", {})).toMatch(/veld Telefoon/);
    expect(controleerItem("overleg", "SVR", { over: "Bel de voorzitter: 06-12345678" })).toMatch(/veld Telefoon van een persoon/);
    expect(controleerItem("overleg", "SVR", { over: "Receptie: 015 278 9111" })).toBeUndefined();
  });

  it("maakt een tel:-link", () => {
    expect(telLink("06 12345678")).toBe("tel:0612345678");
    expect(telLink("+31 (0)15 278 1234")).toBe("tel:+31152781234");
    expect(telLink("0031 6 1234 5678")).toBe("tel:+31612345678");
  });

  it("zegt bij een wachtwoord dat het in de kluis hoort", () => {
    expect(controleerItem("account", "Plesk", { over: "wachtwoord: geheim123" })).toBe(
      "Hier lijkt een wachtwoord of code in te staan. Dit hoort in de kluis.",
    );
  });
});
