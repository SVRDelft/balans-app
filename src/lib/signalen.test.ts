import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rekeningposten: [] as { relatieId: string; datum: Date; bedragCenten: number; relatie: { naam: string } }[],
  laatsteBackupOp: null as Date | null,
  laatsteImport: null as { aangemaaktOp: Date } | null,
  regels: [] as { factuur: { id: string; nummer: string } }[],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/portaal/stand", () => ({
  portaalStand: async () => ({ totaal: 17, metWachtwoord: 17, recentIngelogd: 3 }),
}));
vi.mock("@/lib/db", () => ({
  db: {
    rekeningpost: { findMany: async () => mocks.rekeningposten },
    instellingen: { findUnique: async () => ({ laatsteBackupOp: mocks.laatsteBackupOp }) },
    bankimport: { findFirst: async () => mocks.laatsteImport },
    factuurregel: { findMany: async () => mocks.regels },
  },
}));

import {
  backupSignaal,
  bankimportSignaal,
  negatievePosten,
  openRekeningCourant,
  postenOverBegroting,
} from "./signalen";

const nu = new Date("2026-11-30T12:00:00Z");
const dagenTerug = (dagen: number) => new Date(nu.getTime() - dagen * 86_400_000);
const post = (naam: string, begroot: number, gerealiseerd: number, soort = "uitgave") => ({
  id: naam,
  naam,
  soort,
  begrootCenten: begroot,
  gerealiseerdCenten: gerealiseerd,
});

beforeEach(() => {
  mocks.rekeningposten = [];
  mocks.laatsteBackupOp = null;
  mocks.laatsteImport = null;
  mocks.regels = [];
});

describe("posten", () => {
  it("meldt een kostenpost onder nul, met de factuur die het veroorzaakt", async () => {
    mocks.regels = [{ factuur: { id: "f1", nummer: "SVR62-2026-0001" } }];
    const [signaal] = await negatievePosten("b1", [post("Kantoorartikelen", 0, -300)]);
    expect(signaal.toon).toBe("fout");
    expect(signaal.tekst).toContain("Kantoorartikelen");
    expect(signaal.tekst).toContain("SVR62-2026-0001");
    expect(signaal.link?.href).toBe("/beheer/facturen/f1");
  });

  it("negeert opbrengstposten en posten boven nul", async () => {
    expect(await negatievePosten("b1", [post("Bijdragen", 0, -100, "inkomst"), post("Lunch", 0, 100)])).toEqual([]);
  });

  it("waarschuwt vanaf 90% en meldt boven 100% als fout", () => {
    const signalen = postenOverBegroting([
      post("Constitutiekaartjes", 5000, 7813),
      post("Borrels", 10000, 9200),
      post("Drukwerk", 10000, 5000),
      post("Lustrum", 0, 4000),
    ]);
    expect(signalen.map((s) => [s.tekst.split(" staat")[0], s.toon])).toEqual([
      ["Constitutiekaartjes", "fout"],
      ["Borrels", "waarschuwing"],
    ]);
    expect(signalen[0].tekst).toContain("(156%)");
  });
});

describe("rekening-courant", () => {
  it("meldt een saldo op naam van een persoon dat langer dan 14 dagen openstaat", async () => {
    mocks.rekeningposten = [
      { relatieId: "p1", datum: dagenTerug(20), bedragCenten: -2040, relatie: { naam: "Teun" } },
      { relatieId: "p2", datum: dagenTerug(5), bedragCenten: 1000, relatie: { naam: "Itai" } },
    ];
    const signalen = await openRekeningCourant(nu);
    expect(signalen).toHaveLength(1);
    expect(signalen[0].tekst).toContain("Teun");
    expect(signalen[0].tekst).toContain("terugbetalen");
  });

  it("telt vanaf het moment dat het saldo weer van nul af ging", async () => {
    mocks.rekeningposten = [
      { relatieId: "p1", datum: dagenTerug(40), bedragCenten: 500, relatie: { naam: "Teun" } },
      { relatieId: "p1", datum: dagenTerug(30), bedragCenten: -500, relatie: { naam: "Teun" } },
      { relatieId: "p1", datum: dagenTerug(3), bedragCenten: 700, relatie: { naam: "Teun" } },
    ];
    expect(await openRekeningCourant(nu)).toEqual([]);
  });
});

describe("back-up en bank", () => {
  it("meldt een back-up die nooit of meer dan 30 dagen geleden is gedownload", async () => {
    expect((await backupSignaal(nu))?.tekst).toContain("nog nooit");
    mocks.laatsteBackupOp = dagenTerug(31);
    expect((await backupSignaal(nu))?.tekst).toContain("31 dagen geleden");
    mocks.laatsteBackupOp = dagenTerug(10);
    expect(await backupSignaal(nu)).toBeNull();
  });

  it("meldt een bankimport ouder dan 35 dagen", async () => {
    expect((await bankimportSignaal(nu))?.tekst).toContain("nog geen bankafschrift");
    mocks.laatsteImport = { aangemaaktOp: dagenTerug(36) };
    expect(await bankimportSignaal(nu)).not.toBeNull();
    mocks.laatsteImport = { aangemaaktOp: dagenTerug(35) };
    expect(await bankimportSignaal(nu)).toBeNull();
  });
});
