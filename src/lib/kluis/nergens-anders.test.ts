import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// De kluis zit nergens anders in: niet in het zoeken, niet in de export van
// Koople, niet in de volledige back-up en niet in de SQL-export. De database
// wordt hier nagebootst; elke tabel die wordt aangeraakt, wordt genoteerd.

const aangeraakt = vi.hoisted(() => new Set<string>());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/server", () => ({
  haalSessie: async () => ({ gebruikerId: "g1", naam: "Jan Voorbeeld", rol: "BESTUUR" }),
}));
vi.mock("@/lib/audit", () => ({ logAudit: vi.fn() }));
vi.mock("@/lib/db", () => {
  const tabel = (naam: string) =>
    new Proxy(
      {},
      {
        get: (_doel, methode) => async () => {
          aangeraakt.add(naam);
          return methode === "count" ? 0 : methode === "groupBy" ? [] : [];
        },
      },
    );
  return { db: new Proxy({}, { get: (_doel, naam) => tabel(String(naam)) }) };
});

import { GET as exportAlles } from "@/app/api/export/alles/route";
import { GET as exportKoople } from "@/app/api/koople/export/route";
import { GET as zoekKoople } from "@/app/api/koople/zoeken/route";
import { haalSamenhang, haalZoekstukken } from "@/lib/kennisbank/gegevens";

beforeEach(() => aangeraakt.clear());

const isKluis = (naam: string) => /kluis/i.test(naam);

describe("de kluis zit nergens anders in", () => {
  it("niet in het zoeken", async () => {
    await haalZoekstukken();
    await haalSamenhang();
    await zoekKoople(new Request("http://localhost/api/koople/zoeken?q=wachtwoord"));
    expect(aangeraakt.size).toBeGreaterThan(0);
    expect([...aangeraakt].filter(isKluis)).toEqual([]);
  });

  it("niet in de export van Koople", async () => {
    const antwoord = await exportKoople();
    expect(antwoord.status).toBe(200);
    expect([...aangeraakt].filter(isKluis)).toEqual([]);
    expect(await antwoord.text()).not.toMatch(/kluisitem|kluisversie/i);
  });

  it("niet in de volledige back-up", async () => {
    const antwoord = await exportAlles();
    expect(antwoord.status).toBe(200);
    expect(aangeraakt.has("kennisitem")).toBe(true);
    expect([...aangeraakt].filter(isKluis)).toEqual([]);
  });

  it("niet in de SQL-export en niet in de broncode van de exports", () => {
    const lees = (...delen: string[]) => readFileSync(path.join(process.cwd(), ...delen), "utf8");
    expect(lees("scripts", "exporteer-sql.mjs")).not.toMatch(/Kluis/);
    for (const bestand of [
      ["src", "app", "api", "export", "alles", "route.ts"],
      ["src", "app", "api", "koople", "export", "route.ts"],
      ["src", "app", "api", "koople", "zoeken", "route.ts"],
      ["src", "lib", "kennisbank", "zoeken.ts"],
    ]) {
      // Geen databasetoegang tot de kluis en geen import van de kluismodule;
      // een commentaar dat uitlegt waarom de kluis er niet in zit, mag wel.
      expect(lees(...bestand), bestand.join("/")).not.toMatch(/\.kluis(?:item|versie)\b|@\/lib\/kluis/i);
    }
  });
});
