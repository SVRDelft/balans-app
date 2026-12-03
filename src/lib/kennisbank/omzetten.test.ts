import { describe, expect, it } from "vitest";

import { leesImport } from "./import";
import { planOmzetting, uniekeSlug, zetOm, type Kennisrij } from "./omzetten";
import { OUDE_KLUISTEKST, soortVan } from "./soorten";

// Alles met nepwaarden: echte namen en nummers horen niet in de repository.

const soort = (sleutel: string) => soortVan(sleutel)!;

describe("omzetten naar Koople", () => {
  it("zet een oud persoonskaartje om, met het nummer uit de notities in het telefoonveld", () => {
    const { velden, wijzigingen } = zetOm(soort("persoon"), {
      rol: "Beleidsmedewerker",
      organisatie: "TU Delft",
      email: "jan@voorbeeld.nl",
      onderwerpen: ["huisvesting", "welzijn"],
      notities: "Bereikbaar op di en do. Tel. 015 278 1234, mobiel 06 12345678.",
    });
    expect(velden).toMatchObject({
      functie: "Beleidsmedewerker",
      organisatie: "TU Delft",
      email: "jan@voorbeeld.nl",
      waarvoor: ["huisvesting", "welzijn"],
      telVast: "015 278 1234",
      telMobiel: "06 12345678",
    });
    expect(velden.over).toContain("Bereikbaar op di en do.");
    expect(velden.over).not.toMatch(/\d{4}/);
    expect(wijzigingen).toContain("notities → Over");
    expect(velden).not.toHaveProperty("notities");
  });

  it("zet uitleg in Over en laat de nieuwe velden staan", () => {
    const { velden } = zetOm(soort("overleg"), { frequentie: "maandelijks", wie: "Alle voorzitters", uitleg: "In het Engels." });
    expect(velden).toMatchObject({ frequentie: "maandelijks", deelnemers: "Alle voorzitters", over: "In het Engels." });
  });

  it("is veilig om twee keer te draaien", () => {
    const eerste = zetOm(soort("persoon"), { rol: "Rector", notities: "Via het secretariaat." }).velden;
    const tweede = zetOm(soort("persoon"), eerste);
    expect(tweede.velden).toEqual(eerste);
    expect(tweede.wijzigingen).toEqual([]);
  });

  it("gooit niets weg: onbekende velden komen in Over", () => {
    const { velden } = zetOm(soort("traditie"), { categorie: "Borrel", oudVeld: "iets belangrijks", uitleg: "Zo gaat het." });
    expect(velden.over).toBe("Zo gaat het.\n\n**oudVeld:** iets belangrijks");
  });

  it("maakt van een adres een website en laat de oude kluisregel vallen", () => {
    const { velden } = zetOm(soort("account"), {
      waar: "voorbeeld.nl",
      waarvoor: "Mail",
      bijWissel: "Wachtwoord veranderen",
      inloggegevens: OUDE_KLUISTEKST,
    });
    expect(velden).toMatchObject({ website: "https://voorbeeld.nl", waar: "", bijWissel: ["Wachtwoord veranderen"], over: "" });
  });

  it("maakt van regels links als de pagina bestaat, en zet de rest in Over", () => {
    const zoek = (doel: string, titel: string) => (doel === "overleg" && titel === "SVR" ? "SVR" : undefined);
    const { velden } = zetOm(
      soort("portefeuille"),
      { vergaderingen: ["SVR (10× per jaar)", "Koffie met de rector"], contacten: ["Jan Voorbeeld"] },
      zoek,
    );
    expect(velden.vergaderingen).toEqual(["SVR"]);
    expect(velden.contacten).toEqual(["Jan Voorbeeld"]);
    expect(velden.over).toContain("- SVR (10× per jaar)");
    expect(velden.over).toContain("- Koffie met de rector");
  });

  it("plant adressen, telt wijzigingen en verliest geen woord", () => {
    const rijen: Kennisrij[] = [
      { id: "c1", soort: "persoon", titel: "Jan Voorbeeld", slug: "c1", velden: JSON.stringify({ rol: "Docent", notities: "Houdt van taart." }) },
      { id: "c2", soort: "persoon", titel: "Jan Voorbeeld", slug: "c2", velden: JSON.stringify({ rol: "Student" }) },
      { id: "c3", soort: "overleg", titel: "Nieuw", slug: "c3", velden: "{}" },
    ];
    const plan = planOmzetting(rijen, [], soortVan);
    expect(plan.map((stap) => stap.slug)).toEqual(["jan-voorbeeld", "jan-voorbeeld-2", "nieuw-2"]);
    expect(plan.every((stap) => stap.verloren.length === 0)).toBe(true);
    // Na het omzetten is er niets meer te doen.
    const daarna = planOmzetting(
      plan.map((stap) => ({ ...rijen.find((r) => r.id === stap.id)!, slug: stap.slug, velden: JSON.stringify(stap.velden) })),
      [],
      soortVan,
    );
    expect(daarna.every((stap) => stap.wijzigingen.length === 0)).toBe(true);
  });

  it("geeft een uniek adres en nooit een vaste pagina", () => {
    expect(uniekeSlug("Café Ünïcode!", () => false)).toBe("cafe-unicode");
    expect(uniekeSlug("Nieuw", () => false)).toBe("nieuw-2");
    expect(uniekeSlug("???", () => false, "persoon")).toBe("persoon");
    expect(uniekeSlug("A", (slug) => slug === "a")).toBe("a-2");
  });

  it("leest een importbestand in het oude formaat via dezelfde omzetting", () => {
    const bestand = leesImport(
      JSON.stringify({
        documenten: [],
        items: [{ soort: "persoon", titel: "Jan", velden: { rol: "Docent", notities: "Zie [[SVR]]." } }],
      }),
    );
    expect(bestand.items[0].velden).toMatchObject({ functie: "Docent", over: "Zie [[SVR]]." });
  });
});
