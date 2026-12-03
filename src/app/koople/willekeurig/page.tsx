import { redirect } from "next/navigation";

import { vereisBestuur } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { itemAdres } from "@/lib/kennisbank/links";
import { soortVan } from "@/lib/kennisbank/soorten";
import { documentAdres } from "@/lib/kennisbank/tekst";

/**
 * "Ik voel me koepelig": een willekeurige pagina. Een pagina die op de server
 * doorstuurt, met een adres zonder domein: achter Passenger kent de app zijn
 * eigen buitenadres niet, en een route die met een volledig adres doorstuurde
 * kwam daar op het verkeerde adres uit.
 */
export const dynamic = "force-dynamic";

export default async function Willekeurig() {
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
  redirect(adressen.length > 0 ? adressen[Math.floor(Math.random() * adressen.length)] : "/koople");
}
