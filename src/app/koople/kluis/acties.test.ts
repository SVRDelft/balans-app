import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// De kluis: tonen en kopiëren komen altijd in het auditlog, zonder de waarde;
// dicht is dicht; verboden gegevens worden geweigerd.

const SLEUTEL = randomBytes(32).toString("hex");
process.env.KLUIS_SLEUTEL = SLEUTEL;

const m = vi.hoisted(() => ({
  bestuur: vi.fn(),
  audit: vi.fn(),
  koekje: vi.fn(),
  db: {
    kluisitem: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
    kluisversie: { create: vi.fn(), findUnique: vi.fn() },
    kennisitem: { findFirst: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((pad: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { pad });
  }),
  unstable_rethrow: (fout: unknown) => {
    if (fout instanceof Error && fout.message === "NEXT_REDIRECT") throw fout;
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: m.koekje() }), set: vi.fn(), delete: vi.fn() }),
}));
vi.mock("@/lib/auth/server", () => ({ vereisBestuur: m.bestuur }));
vi.mock("@/lib/auth/gebruikers", () => ({
  controleerEigenWachtwoord: vi.fn(), isGeblokkeerd: vi.fn(), telMisluktePoging: vi.fn(), wisPogingen: vi.fn(),
}));
vi.mock("@/lib/audit", () => ({ logAudit: m.audit }));
vi.mock("@/lib/db", () => ({ db: m.db }));

import { maakKluiskoekje, versleutel } from "@/lib/kluis/versleutelen";

import { bewaarKluisitem, haalGeheim } from "./acties";

const formulier = (velden: Record<string, string>) => {
  const f = new FormData();
  for (const [naam, waarde] of Object.entries(velden)) f.append(naam, waarde);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.bestuur.mockResolvedValue({ gebruikerId: "g1", naam: "Jan Voorbeeld", rol: "BESTUUR" });
  m.koekje.mockReturnValue(maakKluiskoekje("g1"));
  m.db.$transaction.mockImplementation((taak: (tx: unknown) => unknown) => taak(m.db));
  m.db.kluisitem.findUnique.mockResolvedValue({
    id: "k1",
    titel: "Instagram",
    gebruikersnaam: versleutel("svr_voorbeeld", "gebruikersnaam"),
    wachtwoord: versleutel("Nep-Wachtwoord-42", "wachtwoord"),
    notitie: versleutel("", "notitie"),
  });
  m.db.kluisitem.create.mockResolvedValue({ id: "k2" });
});

describe("tonen en kopiëren", () => {
  it("geeft het wachtwoord en schrijft het in het auditlog, zonder de waarde", async () => {
    expect(await haalGeheim("k1", "wachtwoord", "tonen")).toEqual({ waarde: "Nep-Wachtwoord-42" });
    expect(m.audit).toHaveBeenCalledTimes(1);
    const regel = m.audit.mock.calls[0][0];
    expect(regel).toMatchObject({ gebruiker: "Jan Voorbeeld", entiteit: "Kluis", entiteitId: "k1", actie: "getoond" });
    expect(regel.samenvatting).toBe('Kluis: wachtwoord van "Instagram" getoond');
    expect(JSON.stringify(m.audit.mock.calls)).not.toContain("Nep-Wachtwoord");
  });

  it("schrijft ook kopiëren in het auditlog", async () => {
    await haalGeheim("k1", "wachtwoord", "kopieren");
    expect(m.audit.mock.calls[0][0].actie).toBe("gekopieerd");
  });

  it("geeft niets als de kluis dicht is of het koekje van een ander is", async () => {
    for (const koekje of [undefined, maakKluiskoekje("iemand-anders"), "vervalst.koekje"]) {
      m.koekje.mockReturnValue(koekje);
      const antwoord = await haalGeheim("k1", "wachtwoord", "tonen");
      expect(antwoord.waarde).toBeUndefined();
      expect(antwoord.fout).toMatch(/dicht/);
    }
    expect(m.db.kluisitem.findUnique).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("geeft niets zonder bestuur", async () => {
    m.bestuur.mockRejectedValue(new Error("REDIRECT"));
    await expect(haalGeheim("k1", "wachtwoord", "tonen")).rejects.toThrow("REDIRECT");
    expect(m.db.kluisitem.findUnique).not.toHaveBeenCalled();
  });
});

describe("opslaan", () => {
  it("versleutelt alles en zet geen waarde in het auditlog", async () => {
    await expect(
      bewaarKluisitem({}, formulier({ titel: "Canva", gebruikersnaam: "svr@voorbeeld.nl", wachtwoord: "Nep-Canva-99", notitie: "geen" })),
    ).rejects.toThrow("NEXT_REDIRECT");
    const data = m.db.kluisitem.create.mock.calls[0][0].data;
    for (const veld of ["gebruikersnaam", "wachtwoord", "notitie"]) expect(data[veld]).toMatch(/^v1:/);
    expect(JSON.stringify(data)).not.toContain("Nep-Canva");
    expect(JSON.stringify(m.audit.mock.calls)).not.toMatch(/Nep-Canva|svr@voorbeeld/);
  });

  it("weigert een IBAN of pincode", async () => {
    const { fout } = await bewaarKluisitem({}, formulier({ titel: "Bank", gebruikersnaam: "NL91 ABNA 0417 1643 00", wachtwoord: "x" }));
    expect(fout).toMatch(/IBAN's horen niet in de kluis/);
    expect((await bewaarKluisitem({}, formulier({ titel: "Pinpas", wachtwoord: "1234" }))).fout).toMatch(/Pincodes/);
    expect(m.db.kluisitem.create).not.toHaveBeenCalled();
  });

  it("bewaart bij een wijziging de vorige versie, versleuteld", async () => {
    m.db.kluisitem.updateMany.mockResolvedValue({ count: 1 });
    await expect(bewaarKluisitem({}, formulier({ id: "k1", versie: "1", titel: "Instagram", wachtwoord: "Nieuw-Nep-1" }))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    const versie = m.db.kluisversie.create.mock.calls[0][0].data;
    expect(versie.gegevens).toMatch(/^v1:/);
    expect(m.db.kluisitem.updateMany.mock.calls[0][0].data.gewisseldOp).toBeInstanceOf(Date);
    expect(m.audit.mock.calls[0][0].samenvatting).toBe('Kluis: "Instagram" gewijzigd (nieuw wachtwoord)');
  });
});
