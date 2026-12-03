// De omzetting naar Koople op de database. Gebruikt door Beheer op de site en
// door scripts/koople-omzetten.mts. Geen "server-only": het script draait buiten
// Next.js. Importeer dit nooit in een clientcomponent.
import type { PrismaClient } from "../../generated/prisma/client";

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

      if (schrijf) {
        for (const stap of plan) {
          const vorige = rijen.find((rij) => rij.id === stap.id)!;
          await tx.kennisversie.create({
            data: {
              doel: "item",
              doelId: vorige.id,
              titel: vorige.titel,
              gegevens: JSON.stringify(vorige),
              reden: MIGRATIEREDEN,
              vervangenDoor: door,
            },
          });
          await tx.kennisitem.update({
            where: { id: vorige.id },
            data: {
              velden: JSON.stringify(stap.velden),
              slug: stap.slug,
              versie: { increment: 1 },
              // De inhoud is niet opnieuw nagekeken: datum en naam blijven staan.
              bijgewerktOp: vorige.bijgewerktOp,
              bijgewerktDoor: vorige.bijgewerktDoor,
            },
          });
        }
        if (plan.length > 0) {
          await tx.auditlog.create({
            data: {
              gebruiker: door,
              entiteit: "Kennisbank",
              actie: "omgezet",
              samenvatting: `Koople-omzetting: ${plan.length} van ${rijen.length} pagina's omgezet (terug te zetten via Geschiedenis)`,
            },
          });
        }
      }
      return { plan, totaal: rijen.length, geschreven: schrijf };
    },
    { timeout: 60_000 },
  );
}
