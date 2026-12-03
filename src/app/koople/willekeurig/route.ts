import { NextResponse } from "next/server";

import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { itemAdres } from "@/lib/kennisbank/links";
import { soortVan } from "@/lib/kennisbank/soorten";
import { documentAdres } from "@/lib/kennisbank/tekst";

/** "Ik voel me koepelig": een willekeurige pagina. Alleen voor het bestuur. */
export const dynamic = "force-dynamic";

export async function GET(verzoek: Request) {
  await vereisBestuur();

  const [items, documenten] = await Promise.all([
    db.kennisitem.findMany({ select: { soort: true, slug: true } }),
    db.kennisdocument.findMany({ select: { slug: true } }),
  ]);
  const adressen = [
    ...items.flatMap((rij) => {
      const soort = soortVan(rij.soort);
      return soort ? [itemAdres(soort.pad, rij.slug)] : [];
    }),
    ...documenten.map((rij) => documentAdres(rij.slug)),
  ];
  const doel = adressen.length > 0 ? adressen[Math.floor(Math.random() * adressen.length)] : "/koople";
  return NextResponse.redirect(new URL(doel, verzoek.url), { headers: { "Cache-Control": "no-store" } });
}
