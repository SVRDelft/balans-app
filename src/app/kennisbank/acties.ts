"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { leesGeheelGetal, leesTekst, voerUit, type ActieStaat } from "@/lib/acties";
import { logAudit } from "@/lib/audit";
import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { vindGeheim } from "@/lib/kennisbank/geheimen";
import { controleerItem, leesImport } from "@/lib/kennisbank/import";
import { uniekeSlug } from "@/lib/kennisbank/omzetten";
import { schoonVelden, soortVan } from "@/lib/kennisbank/soorten";
import { documentAdres, maakSlug } from "@/lib/kennisbank/tekst";

// Elke wijziging bewaart eerst hoe het was (Kennisversie), zodat een vergissing
// op /kennisbank/geschiedenis terug te zetten is. De inhoud zelf komt nooit in
// het auditlog; daar staat alleen wie wat wanneer deed.

const VERLOPEN =
  "Iemand anders heeft dit intussen gewijzigd. Kopieer je tekst, vernieuw de pagina en voeg je wijziging opnieuw toe.";
const MAX_KORT = 180;
const MAX_INHOUD = 400_000;

type Tx = Prisma.TransactionClient;

const vernieuw = () => revalidatePath("/kennisbank", "layout");

function teLang(velden: Record<string, string>): string | undefined {
  const naam = Object.keys(velden).find((sleutel) => velden[sleutel].length > MAX_KORT);
  return naam ? `${naam} mag hooguit ${MAX_KORT} tekens zijn.` : undefined;
}

async function bewaarVorige(
  tx: Tx,
  doel: "document" | "item",
  rij: { id: string; titel: string },
  reden: "gewijzigd" | "verwijderd" | "teruggezet",
  door: string,
) {
  await tx.kennisversie.create({
    data: {
      doel,
      doelId: rij.id,
      titel: rij.titel,
      gegevens: JSON.stringify(rij),
      reden,
      vervangenDoor: door,
    },
  });
}

export async function bewaarDocument(
  _vorigeStaat: ActieStaat,
  formulier: FormData,
): Promise<ActieStaat> {
  const sessie = await vereisBestuur();

  return voerUit(async () => {
    const id = leesTekst(formulier, "id");
    const titel = leesTekst(formulier, "titel");
    const groep = leesTekst(formulier, "groep");
    const ruweInhoud = formulier.get("inhoud");
    const inhoud = typeof ruweInhoud === "string" ? ruweInhoud.replace(/\r\n/g, "\n").trim() : "";
    const bron = leesTekst(formulier, "bron") ?? "";
    const stand = leesTekst(formulier, "stand") ?? "";
    const volgorde = leesGeheelGetal(formulier, "volgorde") ?? 0;

    if (!titel) return { fout: "Vul een titel in." };
    if (!groep) return { fout: "Vul in onder welk kopje dit hoort." };
    if (!inhoud) return { fout: "Vul de tekst in." };
    if (inhoud.length > MAX_INHOUD) return { fout: "Deze tekst is te lang; knip hem in tweeën." };
    const lang = teLang({ Titel: titel, Kopje: groep, Bron: bron, Stand: stand });
    if (lang) return { fout: lang };
    const geheim = vindGeheim([titel, bron, inhoud].join("\n"));
    if (geheim) {
      return { fout: `Hier lijkt ${geheim} in te staan. Dat hoort in de wachtwoordkluis, niet hier.` };
    }

    const gegevens = { titel, groep, inhoud, bron, stand, volgorde, bijgewerktDoor: sessie.naam };

    const slug = await db.$transaction(async (tx) => {
      if (id) {
        const vorige = await tx.kennisdocument.findUnique({ where: { id } });
        if (!vorige) throw new Error("Dit document bestaat niet meer.");
        const { count } = await tx.kennisdocument.updateMany({
          where: { id, versie: leesGeheelGetal(formulier, "versie") ?? -1 },
          data: { ...gegevens, versie: { increment: 1 } },
        });
        if (count === 0) throw new Error(VERLOPEN);
        await bewaarVorige(tx, "document", vorige, "gewijzigd", sessie.naam);
        await logAudit(
          {
            gebruiker: sessie.naam,
            entiteit: "Kennisbank",
            entiteitId: id,
            actie: "gewijzigd",
            samenvatting: `Document "${titel}" gewijzigd`,
          },
          tx,
        );
        return vorige.slug;
      }

      // Het adres komt van de titel; bestaat dat al, dan met een nummer erachter.
      const basis = maakSlug(titel).slice(0, 70) || "document";
      let slug = basis;
      for (let n = 2; await tx.kennisdocument.findUnique({ where: { slug } }); n++) slug = `${basis}-${n}`;
      const nieuw = await tx.kennisdocument.create({ data: { ...gegevens, slug } });
      await logAudit(
        {
          gebruiker: sessie.naam,
          entiteit: "Kennisbank",
          entiteitId: nieuw.id,
          actie: "toegevoegd",
          samenvatting: `Document "${titel}" toegevoegd`,
        },
        tx,
      );
      return slug;
    });

    vernieuw();
    redirect(documentAdres(slug));
  });
}

export async function bewaarItem(
  _vorigeStaat: ActieStaat,
  formulier: FormData,
): Promise<ActieStaat> {
  const sessie = await vereisBestuur();

  return voerUit(async () => {
    const id = leesTekst(formulier, "id");
    const soort = soortVan(leesTekst(formulier, "soort") ?? "");
    if (!soort) return { fout: "Onbekende soort." };
    const titel = leesTekst(formulier, "titel");
    if (!titel) return { fout: `Vul in: ${soort.titelLabel.toLowerCase()}.` };

    const velden = schoonVelden(
      soort,
      Object.fromEntries(
        soort.velden.map((veld) => [
          veld.sleutel,
          veld.type === "maanden"
            ? formulier.getAll(veld.sleutel).map(String)
            : (leesTekst(formulier, veld.sleutel) ?? ""),
        ]),
      ),
    );
    const bron = leesTekst(formulier, "bron") ?? "";
    const kop = leesTekst(formulier, "kop") ?? "";
    const stand = leesTekst(formulier, "stand") ?? "";
    const lang = teLang({ [soort.titelLabel]: titel, Bron: bron, Kopje: kop, Stand: stand });
    if (lang) return { fout: lang };
    const fout = controleerItem(soort.sleutel, titel, velden, bron);
    if (fout) return { fout };

    const gegevens = {
      titel,
      velden: JSON.stringify(velden),
      documentSlug: leesTekst(formulier, "documentSlug") ?? null,
      kop,
      bron,
      stand,
      volgorde: leesGeheelGetal(formulier, "volgorde") ?? 0,
      bijgewerktDoor: sessie.naam,
    };

    const itemId = await db.$transaction(async (tx) => {
      let doelId = id;
      if (doelId) {
        const vorige = await tx.kennisitem.findUnique({ where: { id: doelId } });
        if (!vorige || vorige.soort !== soort.sleutel) throw new Error("Dit bestaat niet meer.");
        const { count } = await tx.kennisitem.updateMany({
          where: { id: doelId, versie: leesGeheelGetal(formulier, "versie") ?? -1 },
          data: { ...gegevens, versie: { increment: 1 } },
        });
        if (count === 0) throw new Error(VERLOPEN);
        await bewaarVorige(tx, "item", vorige, "gewijzigd", sessie.naam);
      } else {
        const bezet = new Set(
          (await tx.kennisitem.findMany({ where: { soort: soort.sleutel }, select: { slug: true } })).map((r) => r.slug),
        );
        const slug = uniekeSlug(titel, (s) => bezet.has(s), soort.enkelvoud);
        doelId = (await tx.kennisitem.create({ data: { ...gegevens, slug, soort: soort.sleutel } })).id;
      }
      await logAudit(
        {
          gebruiker: sessie.naam,
          entiteit: "Kennisbank",
          entiteitId: doelId,
          actie: id ? "gewijzigd" : "toegevoegd",
          samenvatting: `${soort.meervoud}: "${titel}" ${id ? "gewijzigd" : "toegevoegd"}`,
        },
        tx,
      );
      return doelId;
    });

    vernieuw();
    redirect(`/kennisbank/${soort.pad}#${itemId}`);
  });
}

export async function verwijder(
  _vorigeStaat: ActieStaat,
  formulier: FormData,
): Promise<ActieStaat> {
  const sessie = await vereisBestuur();

  return voerUit(async () => {
    const id = leesTekst(formulier, "id");
    const doel = leesTekst(formulier, "doel");
    if (!id || (doel !== "document" && doel !== "item")) return { fout: "Onbekend onderdeel." };

    const pad = await db.$transaction(async (tx) => {
      const rij =
        doel === "document"
          ? await tx.kennisdocument.findUnique({ where: { id } })
          : await tx.kennisitem.findUnique({ where: { id } });
      if (!rij) throw new Error("Dit bestaat niet meer.");
      await bewaarVorige(tx, doel, rij, "verwijderd", sessie.naam);
      if (doel === "document") await tx.kennisdocument.delete({ where: { id } });
      else await tx.kennisitem.delete({ where: { id } });
      await logAudit(
        {
          gebruiker: sessie.naam,
          entiteit: "Kennisbank",
          entiteitId: id,
          actie: "verwijderd",
          samenvatting: `"${rij.titel}" verwijderd (terug te zetten via Geschiedenis)`,
        },
        tx,
      );
      return "soort" in rij ? soortVan(rij.soort)?.pad ?? "" : "documenten";
    });

    vernieuw();
    redirect(`/kennisbank/${pad}`);
  });
}

/** Zet een oude versie terug. Wat er nu staat, wordt zelf ook weer bewaard. */
export async function zetTerug(
  _vorigeStaat: ActieStaat,
  formulier: FormData,
): Promise<ActieStaat> {
  const sessie = await vereisBestuur();

  return voerUit(async () => {
    const versieId = leesTekst(formulier, "id");
    if (!versieId) return { fout: "Onbekende versie." };

    const titel = await db.$transaction(async (tx) => {
      const versie = await tx.kennisversie.findUnique({ where: { id: versieId } });
      if (!versie) throw new Error("Deze versie bestaat niet meer.");
      const oud = JSON.parse(versie.gegevens) as Record<string, unknown>;

      if (versie.doel === "document") {
        const nu = await tx.kennisdocument.findUnique({ where: { id: versie.doelId } });
        const gegevens = {
          titel: String(oud.titel),
          groep: String(oud.groep),
          volgorde: Number(oud.volgorde) || 0,
          bron: String(oud.bron ?? ""),
          stand: String(oud.stand ?? ""),
          inhoud: String(oud.inhoud),
          bijgewerktDoor: sessie.naam,
        };
        if (nu) {
          await bewaarVorige(tx, "document", nu, "teruggezet", sessie.naam);
          await tx.kennisdocument.update({
            where: { id: nu.id },
            data: { ...gegevens, versie: { increment: 1 } },
          });
        } else {
          const basis = String(oud.slug);
          let slug = basis;
          for (let n = 2; await tx.kennisdocument.findUnique({ where: { slug } }); n++) slug = `${basis}-${n}`;
          await tx.kennisdocument.create({ data: { ...gegevens, id: versie.doelId, slug } });
        }
      } else {
        const nu = await tx.kennisitem.findUnique({ where: { id: versie.doelId } });
        const gegevens = {
          titel: String(oud.titel),
          volgorde: Number(oud.volgorde) || 0,
          velden: String(oud.velden),
          documentSlug: typeof oud.documentSlug === "string" ? oud.documentSlug : null,
          kop: String(oud.kop ?? ""),
          bron: String(oud.bron ?? ""),
          stand: String(oud.stand ?? ""),
          bijgewerktDoor: sessie.naam,
        };
        if (nu) {
          await bewaarVorige(tx, "item", nu, "teruggezet", sessie.naam);
          await tx.kennisitem.update({
            where: { id: nu.id },
            data: { ...gegevens, versie: { increment: 1 } },
          });
        } else {
          await tx.kennisitem.create({
            data: {
              ...gegevens,
              id: versie.doelId,
              soort: String(oud.soort),
              slug: typeof oud.slug === "string" && oud.slug ? oud.slug : versie.doelId,
            },
          });
        }
      }

      await logAudit(
        {
          gebruiker: sessie.naam,
          entiteit: "Kennisbank",
          entiteitId: versie.doelId,
          actie: "teruggezet",
          samenvatting: `Oude versie van "${versie.titel}" teruggezet`,
        },
        tx,
      );
      return versie.titel;
    });

    vernieuw();
    return { melding: `"${titel}" is teruggezet.` };
  });
}

/** Voegt toe wat er nog niet is; wat al bestaat blijft zoals het is. */
export async function importeer(
  _vorigeStaat: ActieStaat,
  formulier: FormData,
): Promise<ActieStaat> {
  const sessie = await vereisBestuur();

  return voerUit(async () => {
    const bestand = formulier.get("bestand");
    if (!(bestand instanceof File) || bestand.size === 0) return { fout: "Kies een bestand." };
    if (bestand.size > 5 * 1024 * 1024) return { fout: "Het bestand mag hooguit 5 MB zijn." };
    const inhoud = leesImport(await bestand.text());

    const uitkomst = await db.$transaction(
      async (tx) => {
        const slugs = new Set(
          (await tx.kennisdocument.findMany({ select: { slug: true } })).map((rij) => rij.slug),
        );
        const sleutel = (item: { soort: string; titel: string }) => `${item.soort}|${item.titel}`;
        const items = new Set(
          (await tx.kennisitem.findMany({ select: { soort: true, titel: true } })).map(sleutel),
        );
        const nieuweDocumenten = inhoud.documenten.filter((document) => !slugs.has(document.slug));
        const nieuweItems = inhoud.items.filter((item) => !items.has(sleutel(item)));

        await tx.kennisdocument.createMany({
          data: nieuweDocumenten.map((document) => ({ ...document, bijgewerktDoor: sessie.naam })),
        });
        const bezet = new Set(
          (await tx.kennisitem.findMany({ select: { soort: true, slug: true } })).map((r) => `${r.soort}|${r.slug}`),
        );
        await tx.kennisitem.createMany({
          data: nieuweItems.map((item) => ({
            ...item,
            slug: (() => {
              const slug = uniekeSlug(item.slug ?? item.titel, (s) => bezet.has(`${item.soort}|${s}`), item.soort);
              bezet.add(`${item.soort}|${slug}`);
              return slug;
            })(),
            documentSlug: item.documentSlug ?? null,
            velden: JSON.stringify(item.velden),
            bijgewerktDoor: sessie.naam,
          })),
        });

        const overgeslagen =
          inhoud.documenten.length + inhoud.items.length - nieuweDocumenten.length - nieuweItems.length;
        const samenvatting = `${nieuweDocumenten.length} documenten en ${nieuweItems.length} kaartjes toegevoegd, ${overgeslagen} bestonden al`;
        await logAudit(
          {
            gebruiker: sessie.naam,
            entiteit: "Kennisbank",
            actie: "geïmporteerd",
            samenvatting: `Kennisbank ingelezen: ${samenvatting}`,
          },
          tx,
        );
        return samenvatting;
      },
      { timeout: 30_000 },
    );

    vernieuw();
    return { melding: `Klaar: ${uitkomst}.` };
  });
}
