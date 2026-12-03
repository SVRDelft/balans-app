import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => {
  const tabel = () => ({
    findUnique: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), update: vi.fn(),
    create: vi.fn(), createMany: vi.fn(), delete: vi.fn(),
  });
  const db = {
    kennisdocument: tabel(), kennisitem: tabel(), kennisversie: tabel(),
    $transaction: vi.fn(),
  };
  return { db, bestuur: vi.fn(), audit: vi.fn(), redirect: vi.fn() };
});

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: m.redirect, unstable_rethrow: () => {} }));
vi.mock("@/lib/auth/server", () => ({ vereisBestuur: m.bestuur }));
vi.mock("@/lib/audit", () => ({ logAudit: m.audit }));
vi.mock("@/lib/db", () => ({ db: m.db }));

import { bewaarDocument, bewaarItem, importeer, verwijder, zetTerug } from "./acties";

const formulier = (velden: Record<string, string>) => {
  const f = new FormData();
  for (const [naam, waarde] of Object.entries(velden)) f.append(naam, waarde);
  return f;
};
const DOC = { id: "d1", slug: "a", titel: "Oud", groep: "G", volgorde: 1, bron: "", stand: "", inhoud: "oude tekst", versie: 3 };
const invoer = { id: "d1", versie: "3", titel: "Nieuw", groep: "G", inhoud: "nieuwe tekst" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.bestuur.mockResolvedValue({ naam: "Teun", rol: "BESTUUR" });
  m.db.$transaction.mockImplementation((taak: (tx: unknown) => unknown) => taak(m.db));
  m.db.kennisdocument.findUnique.mockResolvedValue(DOC);
  m.db.kennisdocument.updateMany.mockResolvedValue({ count: 1 });
  m.db.kennisdocument.findMany.mockResolvedValue([]);
  m.db.kennisitem.findMany.mockResolvedValue([]);
});

describe("kennisbank bewerken", () => {
  it.each([["bewaarDocument", bewaarDocument], ["bewaarItem", bewaarItem], ["verwijder", verwijder], ["zetTerug", zetTerug], ["importeer", importeer]])(
    "%s doet niets zonder bestuur",
    async (_naam, actie) => {
      m.bestuur.mockRejectedValue(new Error("REDIRECT"));
      await expect(actie({}, formulier(invoer))).rejects.toThrow("REDIRECT");
      expect(m.db.$transaction).not.toHaveBeenCalled();
    },
  );

  it("bewaart de vorige versie en zet de tekst niet in het auditlog", async () => {
    expect((await bewaarDocument({}, formulier(invoer))).fout).toBeUndefined();
    const versie = m.db.kennisversie.create.mock.calls[0][0].data;
    expect(JSON.parse(versie.gegevens).inhoud).toBe("oude tekst");
    expect(versie.reden).toBe("gewijzigd");
    expect(JSON.stringify(m.audit.mock.calls)).not.toContain("tekst");
    expect(m.redirect).toHaveBeenCalledWith("/koople/documenten/a");
  });

  it("overschrijft niet wat een ander intussen deed", async () => {
    m.db.kennisdocument.updateMany.mockResolvedValue({ count: 0 });
    expect((await bewaarDocument({}, formulier(invoer))).fout).toMatch(/intussen gewijzigd/);
    expect(m.db.kennisversie.create).not.toHaveBeenCalled();
  });

  it("slaat geen geheim op en herhaalt het niet", async () => {
    const { fout } = await bewaarDocument({}, formulier({ ...invoer, inhoud: "wachtwoord: kaas123" }));
    expect(fout).toMatch(/hoort in de kluis/);
    expect(fout).not.toContain("kaas123");
    expect(m.db.$transaction).not.toHaveBeenCalled();
  });

  it("geeft een nieuw document een eigen adres", async () => {
    m.db.kennisdocument.findMany.mockResolvedValue([{ slug: "a" }]);
    m.db.kennisdocument.create.mockResolvedValue({ id: "d2" });
    await bewaarDocument({}, formulier({ titel: "A", groep: "G", inhoud: "x" }));
    expect(m.db.kennisdocument.create.mock.calls[0][0].data.slug).toBe("a-2");
  });

  it("weigert een kaartje van een andere soort te overschrijven", async () => {
    m.db.kennisitem.findUnique.mockResolvedValue({ id: "i", soort: "account", titel: "x" });
    const { fout } = await bewaarItem({}, formulier({ id: "i", soort: "persoon", titel: "x", versie: "1" }));
    expect(fout).toMatch(/bestaat niet meer/);
    expect(m.db.kennisitem.updateMany).not.toHaveBeenCalled();
  });

  it("maakt een verwijdering terug te zetten onder hetzelfde id en adres", async () => {
    await verwijder({}, formulier({ id: "d1", doel: "document" }));
    const versie = m.db.kennisversie.create.mock.calls[0][0].data;
    expect(versie).toMatchObject({ reden: "verwijderd", doelId: "d1" });
    expect(m.db.kennisdocument.delete).toHaveBeenCalled();

    m.db.kennisversie.findUnique.mockResolvedValue({ ...versie, id: "v1" });
    m.db.kennisdocument.findUnique.mockResolvedValue(null);
    expect((await zetTerug({}, formulier({ id: "v1" }))).melding).toMatch(/teruggezet/);
    expect(m.db.kennisdocument.create.mock.calls[0][0].data).toMatchObject({
      id: "d1", slug: "a", inhoud: "oude tekst",
    });
  });

  it("voegt bij inlezen alleen toe wat er nog niet is", async () => {
    m.db.kennisdocument.findMany.mockResolvedValue([{ slug: "a" }]);
    m.db.kennisitem.findMany.mockResolvedValue([]);
    const f = new FormData();
    f.append("bestand", new File([JSON.stringify({
      documenten: ["a", "b"].map((slug) => ({ slug, titel: slug, groep: "G", inhoud: "x" })),
      items: [{ soort: "traditie", titel: "Taart", velden: { uitleg: "ja" } }],
    })], "k.json"));
    expect((await importeer({}, f)).melding).toBe("Klaar: 1 documenten en 1 pagina's toegevoegd, 1 bestonden al.");
    expect(m.db.kennisdocument.createMany.mock.calls[0][0].data.map((d: { slug: string }) => d.slug)).toEqual(["b"]);
  });
});
