import "server-only";

import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { itemAdres } from "@/lib/kennisbank/links";
import { soortVan } from "@/lib/kennisbank/soorten";

import { KLUIS_COOKIE, leesKluiskoekje, ontsleutel, sleutelstatus } from "./versleutelen";

// Lezen uit de kluis. Wachtwoord en notitie komen hier nooit uit: die haalt
// alleen de actie "tonen" op, en die schrijft dat in het auditlog.

/** Tot wanneer de kluis open is voor deze persoon (ms), of niets. */
export async function kluisOpenTot(gebruikerId: string): Promise<number | null> {
  if (sleutelstatus() !== "ok") return null;
  return leesKluiskoekje((await cookies()).get(KLUIS_COOKIE)?.value, gebruikerId);
}

/**
 * Het begin van het huidige bestuursjaar voor de wissel: 15 augustus. Een
 * wachtwoord dat daarna is veranderd, telt als gewisseld.
 */
export function wisselmoment(nu = new Date()): Date {
  const jaar = nu.getUTCMonth() > 7 || (nu.getUTCMonth() === 7 && nu.getUTCDate() >= 15) ? nu.getUTCFullYear() : nu.getUTCFullYear() - 1;
  return new Date(Date.UTC(jaar, 7, 15));
}

export interface Kluisregel {
  id: string;
  titel: string;
  url: string;
  gebruikersnaam: string;
  heeftWachtwoord: boolean;
  heeftNotitie: boolean;
  account?: { titel: string; href: string };
  accountId: string | null;
  gewisseld: boolean;
  gewisseldOp: Date | null;
  gewisseldDoor: string;
  bijgewerktOp: Date;
  bijgewerktDoor: string;
  versie: number;
}

/** Alle kluisitems met de gebruikersnaam leesbaar. Alleen aanroepen als de kluis open is. */
export async function haalKluis(): Promise<Kluisregel[]> {
  const [rijen, accounts] = await Promise.all([
    db.kluisitem.findMany({ orderBy: { titel: "asc" } }),
    db.kennisitem.findMany({ where: { soort: "account" }, select: { id: true, titel: true, slug: true } }),
  ]);
  const pad = soortVan("account")!.pad;
  const vanaf = wisselmoment();
  return rijen.map((rij) => {
    const account = accounts.find((a) => a.id === rij.accountId);
    return {
      id: rij.id,
      titel: rij.titel,
      url: rij.url,
      gebruikersnaam: ontsleutel(rij.gebruikersnaam, "gebruikersnaam"),
      heeftWachtwoord: ontsleutel(rij.wachtwoord, "wachtwoord").length > 0,
      heeftNotitie: ontsleutel(rij.notitie, "notitie").length > 0,
      account: account ? { titel: account.titel, href: itemAdres(pad, account.slug) } : undefined,
      accountId: rij.accountId,
      gewisseld: rij.gewisseldOp !== null && rij.gewisseldOp >= vanaf,
      gewisseldOp: rij.gewisseldOp,
      gewisseldDoor: rij.gewisseldDoor,
      bijgewerktOp: rij.bijgewerktOp,
      bijgewerktDoor: rij.bijgewerktDoor,
      versie: rij.versie,
    };
  });
}

/** Alleen titels en wissel-status: voor de pagina Wissel, ook als de kluis dicht is. */
export async function haalKluiswissel() {
  const vanaf = wisselmoment();
  const rijen = await db.kluisitem.findMany({
    select: { id: true, titel: true, gewisseldOp: true, gewisseldDoor: true },
    orderBy: { titel: "asc" },
  });
  return { vanaf, rijen: rijen.map((rij) => ({ ...rij, gewisseld: rij.gewisseldOp !== null && rij.gewisseldOp >= vanaf })) };
}

export const haalAccountkeuzes = () =>
  db.kennisitem.findMany({ where: { soort: "account" }, select: { id: true, titel: true }, orderBy: { titel: "asc" } });
