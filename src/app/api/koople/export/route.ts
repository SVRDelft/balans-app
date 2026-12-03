import { haalSessie } from "@/lib/auth/server";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { haalItems } from "@/lib/kennisbank/gegevens";

/** De hele kennisbank als JSON, in dezelfde vorm als de import. Alleen het bestuur. */
export const dynamic = "force-dynamic";

export async function GET() {
  const sessie = await haalSessie();
  if (sessie?.rol !== "BESTUUR") {
    return new Response("Niet ingelogd", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const [documenten, items] = await Promise.all([
    db.kennisdocument.findMany({
      select: { slug: true, titel: true, groep: true, volgorde: true, bron: true, stand: true, inhoud: true },
      orderBy: [{ groep: "asc" }, { volgorde: "asc" }],
    }),
    haalItems(),
  ]);

  await logAudit({
    gebruiker: sessie.naam,
    entiteit: "Kennisbank",
    actie: "geëxporteerd",
    samenvatting: `Koople gedownload (${documenten.length} documenten, ${items.length} pagina's, zonder kluis)`,
  });

  const inhoud = {
    documenten,
    items: items.map((item) => ({
      soort: item.soort.sleutel,
      titel: item.titel,
      slug: item.slug,
      volgorde: item.volgorde,
      velden: item.velden,
      documentSlug: item.documentSlug,
      kop: item.kop,
      bron: item.bron,
      stand: item.stand,
    })),
  };
  return new Response(JSON.stringify(inhoud, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="svr-koople-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
