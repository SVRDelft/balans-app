import "server-only";

import { db } from "@/lib/db";
import { formatteerDatum, vandaag } from "@/lib/datum";
import { formatteerEuro } from "@/lib/geld";
import { portaalStand } from "@/lib/portaal/stand";

// Wat het dashboard onder "Te doen" meldt, naast de vervallen facturen en de
// bankcontroles die daar al stonden. Elk signaal zegt wat er is en waar je het
// oplost; de app lost niets zelf op.

export interface Signaal {
  id: string;
  toon: "waarschuwing" | "fout";
  tekst: string;
  link?: { href: string; label: string };
}

/** Wat het dashboard al heeft uitgerekend; hier niet nog eens opvragen. */
export interface PostStand {
  id: string;
  naam: string;
  soort: string;
  begrootCenten: number;
  gerealiseerdCenten: number;
}

const DAG = 24 * 60 * 60 * 1000;
export const BACKUP_DAGEN = 30;
export const BANKIMPORT_DAGEN = 35;
export const REKENING_COURANT_DAGEN = 14;

const dagenGeleden = (moment: Date, nu: Date) => Math.floor((nu.getTime() - moment.getTime()) / DAG);

export async function portaalSignaal(): Promise<Signaal | null> {
  const stand = await portaalStand();
  if (stand.metWachtwoord >= stand.totaal) return null;
  return {
    id: "portaal",
    toon: "waarschuwing",
    tekst: `${stand.metWachtwoord} van ${stand.totaal} hebben een wachtwoord voor het portaal · ${stand.recentIngelogd} hebben de afgelopen 30 dagen ingelogd.`,
    link: { href: "/beheer/portaaltoegang", label: "Naar portaaltoegang" },
  };
}

/**
 * Een kostenpost onder nul. Dat gebeurt als er een factuur op is geboekt (een
 * doorbelasting) die groter is dan de kosten. Vaak hoort die factuur op een
 * opbrengstpost; dat kies je op de factuur zelf.
 */
export async function negatievePosten(boekjaarId: string, posten: PostStand[]): Promise<Signaal[]> {
  const negatief = posten.filter((post) => post.soort === "uitgave" && post.gerealiseerdCenten < 0);
  return Promise.all(
    negatief.map(async (post) => {
      const regels = await db.factuurregel.findMany({
        where: { begrotingspostId: post.id, factuur: { boekjaarId, status: { not: "concept" } } },
        select: { factuur: { select: { id: true, nummer: true } } },
      });
      const facturen = [...new Map(regels.map((regel) => [regel.factuur.id, regel.factuur])).values()];
      const eerste = facturen[0];
      return {
        id: `negatief-${post.id}`,
        toon: "fout" as const,
        tekst: `Kostenpost ${post.naam} staat op ${formatteerEuro(post.gerealiseerdCenten)}${
          facturen.length
            ? `, doordat ${facturen.length === 1 ? "factuur" : "de facturen"} ${facturen.map((f) => f.nummer).join(", ")} als negatieve kosten ${facturen.length === 1 ? "is" : "zijn"} geboekt. Hoort ${facturen.length === 1 ? "hij" : "het"} bij een opbrengstpost?`
            : "."
        }`,
        link: eerste
          ? { href: `/beheer/facturen/${eerste.id}`, label: "Naar de factuur" }
          : { href: "/beheer/exploitatie", label: "Naar de exploitatie" },
      };
    }),
  );
}

/** Kostenposten boven de begroting: vanaf 90% een waarschuwing, boven 100% een fout. */
export function postenOverBegroting(posten: PostStand[]): Signaal[] {
  return posten
    .filter((post) => post.soort === "uitgave" && post.begrootCenten > 0)
    .map((post) => ({ post, deel: post.gerealiseerdCenten / post.begrootCenten }))
    .filter(({ deel }) => deel >= 0.9)
    .sort((a, b) => b.deel - a.deel)
    .map(({ post, deel }) => ({
      id: `begroting-${post.id}`,
      toon: deel > 1 ? ("fout" as const) : ("waarschuwing" as const),
      tekst: `${post.naam} staat op ${formatteerEuro(post.gerealiseerdCenten)} tegen ${formatteerEuro(post.begrootCenten)} begroot (${Math.round(deel * 100)}%).`,
      link: { href: "/beheer/exploitatie", label: "Naar de exploitatie" },
    }));
}

/**
 * Een saldo op naam van een persoon dat langer dan 14 dagen openstaat: iemand
 * heeft iets voorgeschoten of moet nog iets terugbetalen. We tellen vanaf het
 * moment dat het saldo voor het laatst van nul af ging.
 */
export async function openRekeningCourant(nu: Date): Promise<Signaal[]> {
  const posten = await db.rekeningpost.findMany({
    where: { relatie: { type: "persoon" } },
    orderBy: [{ datum: "asc" }, { aangemaaktOp: "asc" }],
    select: { relatieId: true, datum: true, bedragCenten: true, relatie: { select: { naam: true } } },
  });
  const perPersoon = new Map<string, { naam: string; saldo: number; openSinds: Date | null }>();
  for (const post of posten) {
    const stand = perPersoon.get(post.relatieId) ?? { naam: post.relatie.naam, saldo: 0, openSinds: null };
    const was = stand.saldo;
    stand.saldo += post.bedragCenten;
    if (stand.saldo === 0) stand.openSinds = null;
    else if (was === 0) stand.openSinds = post.datum;
    perPersoon.set(post.relatieId, stand);
  }
  return [...perPersoon.entries()]
    .filter(([, stand]) => stand.saldo !== 0 && stand.openSinds && dagenGeleden(stand.openSinds, nu) > REKENING_COURANT_DAGEN)
    .map(([relatieId, stand]) => ({
      id: `rc-${relatieId}`,
      toon: "waarschuwing" as const,
      tekst:
        stand.saldo < 0
          ? `Rekening-courant ${stand.naam}: de SVR moet nog ${formatteerEuro(-stand.saldo)} terugbetalen (open sinds ${formatteerDatum(stand.openSinds!)}).`
          : `Rekening-courant ${stand.naam}: nog ${formatteerEuro(stand.saldo)} te ontvangen (open sinds ${formatteerDatum(stand.openSinds!)}).`,
      link: { href: "/beheer/debiteuren", label: "Naar de rekening-courant" },
    }));
}

export async function backupSignaal(nu: Date): Promise<Signaal | null> {
  const instellingen = await db.instellingen.findUnique({
    where: { id: "svr" },
    select: { laatsteBackupOp: true },
  });
  const laatste = instellingen?.laatsteBackupOp ?? null;
  if (laatste && dagenGeleden(laatste, nu) <= BACKUP_DAGEN) return null;
  return {
    id: "backup",
    toon: "waarschuwing",
    tekst: laatste
      ? `De laatste volledige back-up is van ${formatteerDatum(laatste)}, ${dagenGeleden(laatste, nu)} dagen geleden. Download er een; ICT heeft de site al eens zonder bericht uitgezet.`
      : "Er is nog nooit een volledige back-up gedownload. Doe dat; ICT heeft de site al eens zonder bericht uitgezet.",
    link: { href: "/beheer/overdracht", label: "Naar de back-up" },
  };
}

export async function bankimportSignaal(nu: Date): Promise<Signaal | null> {
  const laatste = await db.bankimport.findFirst({
    orderBy: { aangemaaktOp: "desc" },
    select: { aangemaaktOp: true },
  });
  if (laatste && dagenGeleden(laatste.aangemaaktOp, nu) <= BANKIMPORT_DAGEN) return null;
  return {
    id: "bankimport",
    toon: "waarschuwing",
    tekst: laatste
      ? `Het laatste bankafschrift is op ${formatteerDatum(laatste.aangemaaktOp)} ingelezen, ${dagenGeleden(laatste.aangemaaktOp, nu)} dagen geleden.`
      : "Er is nog geen bankafschrift ingelezen.",
    link: { href: "/beheer/bank", label: "Naar de bank" },
  };
}

export async function haalSignalen(boekjaarId: string, posten: PostStand[]): Promise<Signaal[]> {
  const nu = new Date();
  const [portaal, negatief, rekeningCourant, backup, bank] = await Promise.all([
    portaalSignaal(),
    negatievePosten(boekjaarId, posten),
    openRekeningCourant(vandaag()),
    backupSignaal(nu),
    bankimportSignaal(nu),
  ]);
  return [
    ...negatief,
    ...postenOverBegroting(posten),
    ...rekeningCourant,
    bank,
    backup,
    portaal,
  ].filter((signaal): signaal is Signaal => signaal !== null);
}
