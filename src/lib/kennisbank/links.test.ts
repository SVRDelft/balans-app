import { describe, expect, it } from "vitest";

import nextConfig from "../../../next.config";
import { genoemdIn, maakLinkindex, nieuwAdres, verwijzerVanItem, vervangWikilinks, wikilinksIn, type Linkpagina } from "./links";
import { soortVan } from "./soorten";
import { alsRegels, leesStand, redenOmTeChecken, verschil } from "./versies";

const pagina = (doel: string, titel: string, slug: string, pad = doel): Linkpagina => ({
  doel, titel, slug, href: `/koople/${pad}/${slug}`,
});

const index = maakLinkindex([
  pagina("overleg", "SVR", "svr", "overleggen"),
  pagina("persoon", "Jan Voorbeeld", "jan-voorbeeld", "personen"),
  // De titel is later veranderd; het adres bleef gelijk.
  pagina("persoon", "Piet de Vries", "piet-voorbeeld", "personen"),
  pagina("document", "Overdracht", "overdracht", "documenten"),
]);

describe("[[links]]", () => {
  it("vindt de titels, maar niet in code", () => {
    expect(wikilinksIn("Zie [[SVR]] en [[Jan Voorbeeld|Jan]]. `[[geen]]`\n```\n[[ook geen]]\n```")).toEqual(["SVR", "Jan Voorbeeld"]);
  });

  it("maakt er gewone links van, en een rode link naar aanmaken als de pagina niet bestaat", () => {
    expect(vervangWikilinks("Naar de [[svr]]", index)).toBe("Naar de [svr](</koople/overleggen/svr>)");
    expect(vervangWikilinks("[[Jan Voorbeeld|Jan]]", index)).toBe("[Jan](</koople/personen/jan-voorbeeld>)");
    expect(vervangWikilinks("[[Onbekend (oud)]]", index)).toBe("[Onbekend (oud)](</koople/nieuw?titel=Onbekend%20(oud)>)");
  });

  it("blijft werken na een titelwijziging, via het adres", () => {
    expect(index.vind("Piet Voorbeeld")?.href).toBe("/koople/personen/piet-voorbeeld");
  });

  it("maakt de link naar een nieuwe pagina van de goede soort", () => {
    expect(nieuwAdres("Nieuw overleg", "overleg")).toBe("/koople/overleggen/nieuw?titel=Nieuw%20overleg");
    expect(nieuwAdres("Hoofdstuk", "document")).toBe("/koople/documenten/nieuw?titel=Hoofdstuk");
    expect(nieuwAdres("Iets")).toBe("/koople/nieuw?titel=Iets");
  });

  it("ontsnapt haken in de tekst van een link", () => {
    expect(vervangWikilinks("[[SVR|*vet*]]", index)).toBe("[\\*vet\\*](</koople/overleggen/svr>)");
  });
});

describe("Wordt genoemd in", () => {
  const persoon = soortVan("persoon")!;
  const portefeuille = soortVan("portefeuille")!;
  const verwijzers = [
    verwijzerVanItem(persoon, { titel: "Jan Voorbeeld", velden: { over: "Zit in de [[SVR]]." } }, "/koople/personen/jan-voorbeeld"),
    verwijzerVanItem(portefeuille, { titel: "Voorzitter", velden: { vergaderingen: ["SVR"] } }, "/koople/portefeuilles/voorzitter"),
    verwijzerVanItem(portefeuille, { titel: "Secretaris", velden: { contacten: ["SVR"] } }, "/koople/portefeuilles/secretaris"),
    { doel: "document", titel: "Overdracht", href: "/koople/documenten/overdracht", teksten: ["Zie `[[SVR]]`"], verwijzingen: [] },
  ];

  it("vindt links in tekst en in verwijzingsvelden van de goede soort", () => {
    const svr = index.vind("SVR")!;
    // Secretaris verwijst naar een persoon die SVR heet (die er niet is), niet naar het overleg.
    expect(genoemdIn(svr, verwijzers, index).map((v) => v.titel)).toEqual(["Jan Voorbeeld", "Voorzitter"]);
  });

  it("telt een pagina die naar zichzelf linkt niet mee", () => {
    const jan = index.vind("Jan Voorbeeld")!;
    const zelf = verwijzerVanItem(persoon, { titel: "Jan Voorbeeld", velden: { over: "[[Jan Voorbeeld]]" } }, jan.href);
    expect(genoemdIn(jan, [zelf], index)).toEqual([]);
  });
});

describe("oude adressen", () => {
  it("sturen /kennisbank en de API permanent door naar Koople", async () => {
    const regels = await nextConfig.redirects!();
    const naar = (pad: string) => {
      for (const regel of regels) {
        const bron = regel.source.replace(/:pad\*$/, "");
        if (regel.source.endsWith(":pad*") ? pad.startsWith(bron) : pad === regel.source) {
          expect(regel.permanent).toBe(true);
          return regel.destination.replace(/:pad\*$/, pad.slice(bron.length));
        }
      }
      return pad;
    };
    expect(naar("/kennisbank")).toBe("/koople");
    expect(naar("/kennisbank/personen")).toBe("/koople/personen");
    expect(naar("/kennisbank/documenten/05-vergaderingen")).toBe("/koople/documenten/05-vergaderingen");
    expect(naar("/kennisbank/geschiedenis")).toBe("/koople/beheer");
    expect(naar("/api/kennisbank/export")).toBe("/api/koople/export");
    expect(naar("/beheer")).toBe("/beheer");
  });
});

describe("versies", () => {
  it("toont wat er weg is en wat erbij kwam", () => {
    expect(verschil(["a", "b", "c"], ["a", "x", "c", "d"])).toEqual([
      { soort: "gelijk", tekst: "a" },
      { soort: "weg", tekst: "b" },
      { soort: "erbij", tekst: "x" },
      { soort: "gelijk", tekst: "c" },
      { soort: "erbij", tekst: "d" },
    ]);
  });

  it("zet een pagina om in leesbare regels", () => {
    const regels = alsRegels(soortVan("persoon")!, { titel: "Jan", velden: { functie: "Docent", waarvoor: ["a", "b"], over: "x\ny" } });
    expect(regels).toEqual(["Naam: Jan", "Over:", "x", "y", "Functie: Docent", "Waarvoor benader je deze persoon:", "  - a", "  - b"]);
  });

  it("leest de stand in gewone taal", () => {
    expect(leesStand("1 dec 2026")?.toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(leesStand("nov 2026")?.toISOString().slice(0, 10)).toBe("2026-11-01");
    expect(leesStand("2025-03-04")?.toISOString().slice(0, 10)).toBe("2025-03-04");
    expect(leesStand("ergens")).toBeUndefined();
  });

  it("vraagt om te checken na een jaar, en bij status check", () => {
    const nu = new Date("2026-12-03");
    expect(redenOmTeChecken({ stand: "nov 2026", bijgewerktOp: new Date("2020-01-01") }, nu)).toBeUndefined();
    expect(redenOmTeChecken({ stand: "okt 2025", bijgewerktOp: nu }, nu)).toMatch(/meer dan een jaar/);
    expect(redenOmTeChecken({ stand: "", bijgewerktOp: new Date("2025-11-01") }, nu)).toMatch(/niet gewijzigd/);
    expect(redenOmTeChecken({ stand: "", bijgewerktOp: nu, soort: "persoon", velden: { status: "check" } }, nu)).toMatch(/status check/);
  });
});
