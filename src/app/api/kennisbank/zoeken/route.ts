import { haalSessie } from "@/lib/auth/server";
import { haalZoekstukken } from "@/lib/kennisbank/gegevens";
import { zoek } from "@/lib/kennisbank/zoeken";

/**
 * Zoeken in de kennisbank. De index staat nooit in de browser: die krijgt alleen
 * de treffers, en alleen met een bestuurssessie.
 */
export const dynamic = "force-dynamic";

export async function GET(verzoek: Request) {
  const sessie = await haalSessie();
  if (sessie?.rol !== "BESTUUR") {
    return Response.json(
      { treffers: [] },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const vraag = new URL(verzoek.url).searchParams.get("q")?.trim() ?? "";
  const treffers = vraag.length < 2 ? [] : zoek(await haalZoekstukken(), vraag);
  return Response.json({ treffers }, { headers: { "Cache-Control": "private, no-store" } });
}
