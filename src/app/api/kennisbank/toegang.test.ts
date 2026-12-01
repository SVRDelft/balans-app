import { beforeEach, describe, expect, it, vi } from "vitest";

// De kennisbank is alleen voor het bestuur. Niet ingelogd, een persoonlijk
// account van een vereniging of inloggen "als vereniging": niets van de inhoud.

const mocks = vi.hoisted(() => ({
  sessie: vi.fn(),
  stukken: vi.fn(),
  items: vi.fn(),
  documenten: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/server", () => ({ haalSessie: mocks.sessie }));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.audit }));
vi.mock("@/lib/db", () => ({ db: { kennisdocument: { findMany: mocks.documenten } } }));
vi.mock("@/lib/kennisbank/gegevens", () => ({
  haalZoekstukken: mocks.stukken,
  haalItems: mocks.items,
}));

import { GET as exporteer } from "./export/route";
import { GET as zoek } from "./zoeken/route";

const vraag = () => zoek(new Request("http://localhost/api/kennisbank/zoeken?q=krans"));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.stukken.mockResolvedValue([
    { type: "Document", titel: "Begroting", tekst: "herdenkingskrans", href: "/x" },
  ]);
  mocks.items.mockResolvedValue([]);
  mocks.documenten.mockResolvedValue([]);
});

describe("toegang tot de kennisbank", () => {
  it.each([
    ["niemand", null],
    ["een verenigingsaccount", { gebruikerId: "s", naam: "SV", rol: "SV", relatieId: "r" }],
    ["inloggen als vereniging", { soort: "groep", toegangId: "t", naam: "SV", rol: "PORTAAL" }],
  ])("weigert %s", async (_naam, sessie) => {
    mocks.sessie.mockResolvedValue(sessie);
    const antwoord = await vraag();
    expect(antwoord.status).toBe(401);
    expect(await antwoord.json()).toEqual({ treffers: [] });
    expect((await exporteer()).status).toBe(401);
    // Er is dan ook niets uit de database gelezen.
    expect(mocks.stukken).not.toHaveBeenCalled();
    expect(mocks.items).not.toHaveBeenCalled();
    expect(mocks.documenten).not.toHaveBeenCalled();
  });

  it("laat het bestuur zoeken en downloaden, zonder tussenopslag", async () => {
    mocks.sessie.mockResolvedValue({ gebruikerId: "b", naam: "Bestuur", rol: "BESTUUR" });
    const antwoord = await vraag();
    expect(antwoord.status).toBe(200);
    expect(antwoord.headers.get("Cache-Control")).toMatch(/no-store/);
    expect((await antwoord.json()).treffers[0].titel).toBe("Begroting");
    expect((await exporteer()).status).toBe(200);
  });
});
