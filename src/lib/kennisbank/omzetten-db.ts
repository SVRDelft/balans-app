// De omzetting naar Koople op de database. Gebruikt door Beheer op de site en
// door scripts/koople-omzetten.mts. Geen "server-only": het script draait buiten
// Next.js. Importeer dit nooit in een clientcomponent.
import { Prisma, type PrismaClient } from "../../generated/prisma/client";

import { planOmzetting, type Omzetplan } from "./omzetten";
import { soortVan } from "./soorten";

export const MIGRATIEREDEN = "migratie Koople";

export interface Omzetuitkomst {
  /** Alleen de kaartjes waar iets verandert. */
  plan: Omzetplan[];
  totaal: number;
  geschreven: boolean;
}

export async function zetKennisbankOm(
  db: PrismaClient,
  door: string,
  { schrijf }: { schrijf: boolean },
): Promise<Omzetuitkomst> {
  return db.$transaction(
    async (tx) => {
      const [rijen, documenten] = await Promise.all([
        tx.kennisitem.findMany({ orderBy: [{ soort: "asc" }, { volgorde: "asc" }, { titel: "asc" }] }),
        tx.kennisdocument.findMany({ select: { titel: true } }),
      ]);
      const plan = planOmzetting(rijen, documenten.map((d) => d.titel), soortVan).filter(
        (stap) => stap.wijzigingen.length > 0,
      );

      if (schrijf && plan.length > 0) {
        const perId = new Map(rijen.map((rij) => [rij.id, rij]));
        await tx.kennisversie.createMany({
          data: plan.map((stap) => {
            const vorige = perId.get(stap.id)!;
            return {
              doel: "item",
              doelId: vorige.id,
              titel: vorige.titel,
              gegevens: JSON.stringify(vorige),
              reden: MIGRATIEREDEN,
              vervangenDoor: door,
            };
          }),
        });
        // In blokken van vijftig in één opdracht: honderden losse updates duren
        // op de server te lang. Datum en naam van de laatste wijziging blijven
        // staan, want de inhoud is niet opnieuw nagekeken.
        for (let i = 0; i < plan.length; i += 50) {
          const blok = plan.slice(i, i + 50);
          const velden = Prisma.join(blok.map((stap) => Prisma.sql`WHEN ${stap.id} THEN ${JSON.stringify(stap.velden)}`), " ");
          const slugs = Prisma.join(blok.map((stap) => Prisma.sql`WHEN ${stap.id} THEN ${stap.slug}`), " ");
          const ids = Prisma.join(blok.map((stap) => stap.id));
          await tx.$executeRaw`UPDATE \`Kennisitem\` SET \`velden\` = CASE \`id\` ${velden} END, \`slug\` = CASE \`id\` ${slugs} END, \`versie\` = \`versie\` + 1 WHERE \`id\` IN (${ids})`;
        }
        await tx.auditlog.create({
          data: {
            gebruiker: door,
            entiteit: "Kennisbank",
            actie: "omgezet",
            samenvatting: `Koople-omzetting: ${plan.length} van ${rijen.length} pagina's omgezet (terug te zetten via Geschiedenis)`,
          },
        });
      }
      return { plan, totaal: rijen.length, geschreven: schrijf };
    },
    { timeout: 60_000 },
  );
}
