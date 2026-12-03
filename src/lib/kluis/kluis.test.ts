import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { vindVerbodenInKluis } from "./verboden";
import {
  KLUIS_OPEN_MS,
  leesKluiskoekje,
  leesSleutel,
  maakKluiskoekje,
  maakSterkWachtwoord,
  ontsleutel,
  sleutelstatus,
  versleutel,
} from "./versleutelen";

// Nepwaarden; een echte sleutel of echt wachtwoord hoort nooit in een test.
const sleutel = randomBytes(32);
const andere = randomBytes(32);

describe("versleutelen", () => {
  it("versleutelt en ontsleutelt, elke keer anders", () => {
    const a = versleutel("geheim-voorbeeld", "wachtwoord", sleutel);
    const b = versleutel("geheim-voorbeeld", "wachtwoord", sleutel);
    expect(a).not.toBe(b);
    expect(a).not.toContain("geheim");
    expect(a.startsWith("v1:")).toBe(true);
    expect(ontsleutel(a, "wachtwoord", sleutel)).toBe("geheim-voorbeeld");
    expect(ontsleutel(versleutel("", "notitie", sleutel), "notitie", sleutel)).toBe("");
    expect(ontsleutel(versleutel("wachtwoord met é en 🎂", "notitie", sleutel), "notitie", sleutel)).toBe("wachtwoord met é en 🎂");
  });

  it("weigert een andere sleutel, een ander veld of een aangepaste waarde, zonder de inhoud te noemen", () => {
    const opgeslagen = versleutel("geheim-voorbeeld", "wachtwoord", sleutel);
    expect(() => ontsleutel(opgeslagen, "wachtwoord", andere)).toThrow(/past niet bij KLUIS_SLEUTEL/);
    expect(() => ontsleutel(opgeslagen, "gebruikersnaam", sleutel)).toThrow();
    const bytes = Buffer.from(opgeslagen.slice(3), "base64");
    bytes[bytes.length - 1] ^= 1;
    try {
      ontsleutel(`v1:${bytes.toString("base64")}`, "wachtwoord", sleutel);
      expect.unreachable();
    } catch (fout) {
      expect(String(fout)).not.toContain("geheim");
    }
    expect(() => ontsleutel("platte tekst", "wachtwoord", sleutel)).toThrow(/Onbekende vorm/);
  });

  it("leest de sleutel uit KLUIS_SLEUTEL en zegt wat er mis is", () => {
    expect(leesSleutel("ab".repeat(32))?.length).toBe(32);
    expect(leesSleutel(sleutel.toString("base64"))?.equals(sleutel)).toBe(true);
    expect(leesSleutel("te-kort")).toBeNull();
    expect(sleutelstatus("")).toBe("ontbreekt");
    expect(sleutelstatus(undefined)).toBe("ontbreekt");
    expect(sleutelstatus("abc")).toBe("ongeldig");
    expect(sleutelstatus("ab".repeat(32))).toBe("ok");
  });
});

describe("kluiskoekje", () => {
  const nu = 1_800_000_000_000;
  it("houdt de kluis tien minuten open, alleen voor wie hem opende", () => {
    const koekje = maakKluiskoekje("gebruiker-1", nu, sleutel);
    expect(leesKluiskoekje(koekje, "gebruiker-1", nu + 1000, sleutel)).toBe(nu + KLUIS_OPEN_MS);
    expect(leesKluiskoekje(koekje, "gebruiker-2", nu + 1000, sleutel)).toBeNull();
    expect(leesKluiskoekje(koekje, "gebruiker-1", nu + KLUIS_OPEN_MS + 1, sleutel)).toBeNull();
    expect(leesKluiskoekje(koekje, "gebruiker-1", nu, andere)).toBeNull();
    expect(leesKluiskoekje(koekje, "gebruiker-1", nu, null)).toBeNull();
  });

  it("weigert een aangepast koekje", () => {
    const [, handtekening] = maakKluiskoekje("gebruiker-1", nu, sleutel).split(".");
    const vervalst = Buffer.from(JSON.stringify({ g: "gebruiker-1", t: nu * 2 })).toString("base64url");
    expect(leesKluiskoekje(`${vervalst}.${handtekening}`, "gebruiker-1", nu, sleutel)).toBeNull();
    expect(leesKluiskoekje("onzin", "gebruiker-1", nu, sleutel)).toBeNull();
  });
});

describe("wat niet in de kluis mag", () => {
  const invoer = (deel: Partial<Parameters<typeof vindVerbodenInKluis>[0]>) => ({
    titel: "Instagram", gebruikersnaam: "svr_voorbeeld", wachtwoord: "Lang-Wachtwoord-123", notitie: "", url: "", ...deel,
  });
  it("laat gewone inloggegevens toe", () => {
    expect(vindVerbodenInKluis(invoer({}))).toBeUndefined();
    expect(vindVerbodenInKluis(invoer({ titel: "Pinterest", notitie: "Tweestaps via de bestuurstelefoon" }))).toBeUndefined();
    // Het wachtwoord zelf mag op van alles lijken.
    expect(vindVerbodenInKluis(invoer({ wachtwoord: "NL91ABNA0417164300" }))).toBeUndefined();
  });
  it.each([
    ["IBAN", { gebruikersnaam: "NL91 ABNA 0417 1643 00" }],
    ["BSN", { notitie: "BSN van de penningmeester" }],
    ["BSN", { notitie: "111222333" }],
    ["identiteitsbewijs", { titel: "Paspoort voorzitter" }],
    ["pincode", { titel: "Pinpas ABN AMRO" }],
    ["pincode", { titel: "Bankpas", wachtwoord: "1234" }],
  ])("weigert een %s", (_soort, deel) => {
    expect(vindVerbodenInKluis(invoer(deel))).toMatch(/horen niet in de kluis/);
  });
});

describe("sterk wachtwoord", () => {
  it("is lang en elke keer anders", () => {
    const a = maakSterkWachtwoord();
    expect(a).toHaveLength(20);
    expect(a).not.toBe(maakSterkWachtwoord());
  });
});
