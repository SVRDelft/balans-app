"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";

import { leesGeheelGetal, leesTekst, type ActieStaat } from "@/lib/acties";
import { logAudit } from "@/lib/audit";
import { controleerEigenWachtwoord, isGeblokkeerd, telMisluktePoging, wisPogingen } from "@/lib/auth/gebruikers";
import { vereisBestuur } from "@/lib/auth/server";
import { cookieAlleenOverHttps } from "@/lib/beveiliging";
import { db } from "@/lib/db";
import { kluisOpenTot } from "@/lib/kluis/kluis";
import { vindVerbodenInKluis } from "@/lib/kluis/verboden";
import { KLUIS_COOKIE, KLUIS_OPEN_MS, maakKluiskoekje, ontsleutel, versleutel } from "@/lib/kluis/versleutelen";

// Alles wat de kluis verandert of een geheim laat zien. Elke keer tonen of
// kopiëren, en elke wijziging, komt in het auditlog: wie, welk item, wanneer.
// Nooit de waarde zelf. Fouten worden gelogd zonder hun tekst, want daar kan
// een waarde in staan.

const KLUIS = "/koople/kluis";
const VELDNAAM = { wachtwoord: "wachtwoord", notitie: "notitie" } as const;

class Kluisfout extends Error {}

/** Voert een kluisactie uit; een onverwachte fout wordt een nette melding zonder inhoud. */
async function veilig<T extends ActieStaat>(taak: () => Promise<T>): Promise<T | ActieStaat> {
  try {
    return await taak();
  } catch (fout) {
    // redirect() werkt met een speciale fout; die moet door.
    unstable_rethrow(fout);
    if (fout instanceof Kluisfout) return { fout: fout.message };
    console.error("Kluis: actie mislukt", fout instanceof Error ? fout.name : typeof fout);
    return { fout: "Dat lukte niet. Vernieuw de pagina en probeer het opnieuw." };
  }
}

async function vereisOpenKluis() {
  const sessie = await vereisBestuur();
  if (!(await kluisOpenTot(sessie.gebruikerId))) {
    throw new Kluisfout("De kluis is dicht. Open hem opnieuw met je wachtwoord.");
  }
  return sessie;
}

/** Opent de kluis voor tien minuten, na het opnieuw invoeren van het eigen wachtwoord. */
export async function openKluis(_staat: ActieStaat, formulier: FormData): Promise<ActieStaat> {
  const sessie = await vereisBestuur();
  return veilig(async () => {
    const wachtwoord = String(formulier.get("wachtwoord") ?? "");
    if (!wachtwoord) return { fout: "Vul je wachtwoord in." };
    const sleutels = [`kluis:${sessie.gebruikerId}`];
    if (await isGeblokkeerd(sleutels)) {
      return { fout: "Te vaak een verkeerd wachtwoord. Probeer het over een kwartier opnieuw." };
    }
    if (!(await controleerEigenWachtwoord(sessie.gebruikerId, wachtwoord))) {
      await telMisluktePoging(sleutels);
      await logAudit({ gebruiker: sessie.naam, entiteit: "Kluis", actie: "openen mislukt", samenvatting: "Kluis: verkeerd wachtwoord" });
      return { fout: "Dat is niet je wachtwoord." };
    }
    await wisPogingen(sleutels);
    (await cookies()).set(KLUIS_COOKIE, maakKluiskoekje(sessie.gebruikerId), {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      maxAge: KLUIS_OPEN_MS / 1000,
      secure: cookieAlleenOverHttps(),
    });
    await logAudit({ gebruiker: sessie.naam, entiteit: "Kluis", actie: "geopend", samenvatting: "Kluis geopend (10 minuten)" });
    revalidatePath(KLUIS, "layout");
    return { melding: "De kluis is open." };
  });
}

export async function sluitKluis(): Promise<void> {
  await vereisBestuur();
  (await cookies()).delete(KLUIS_COOKIE);
  redirect(KLUIS);
}

export interface Geheim {
  waarde?: string;
  fout?: string;
}

/** Laat een wachtwoord of notitie zien, of zet hem op het klembord. Altijd in het auditlog. */
export async function haalGeheim(id: string, veld: "wachtwoord" | "notitie", doel: "tonen" | "kopieren"): Promise<Geheim> {
  const sessie = await vereisBestuur();
  return veilig(async () => {
    if (!(await kluisOpenTot(sessie.gebruikerId))) return { fout: "De kluis is dicht. Vernieuw de pagina." };
    if (veld !== "wachtwoord" && veld !== "notitie") return { fout: "Onbekend veld." };
    const rij = await db.kluisitem.findUnique({ where: { id: String(id) } });
    if (!rij) return { fout: "Dit item bestaat niet meer." };
    const waarde = ontsleutel(rij[veld], veld);
    await logAudit({
      gebruiker: sessie.naam,
      entiteit: "Kluis",
      entiteitId: rij.id,
      actie: doel === "tonen" ? "getoond" : "gekopieerd",
      samenvatting: `Kluis: ${VELDNAAM[veld]} van "${rij.titel}" ${doel === "tonen" ? "getoond" : "gekopieerd"}`,
    });
    return { waarde };
  }) as Promise<Geheim>;
}

function leesInvoer(formulier: FormData) {
  const tekst = (naam: string) => String(formulier.get(naam) ?? "");
  return {
    titel: tekst("titel").trim().slice(0, 180),
    url: tekst("url").trim().slice(0, 180),
    gebruikersnaam: tekst("gebruikersnaam").trim().slice(0, 500),
    wachtwoord: tekst("wachtwoord").slice(0, 500),
    notitie: tekst("notitie").replace(/\r\n/g, "\n").trim().slice(0, 4000),
    accountId: leesTekst(formulier, "accountId") ?? null,
  };
}

/** Wat er in een versie komt: alles, versleuteld als één geheel. */
const versleutelVersie = (rij: Record<string, unknown>) => versleutel(JSON.stringify(rij), "versie");

export async function bewaarKluisitem(_staat: ActieStaat, formulier: FormData): Promise<ActieStaat> {
  return veilig(async () => {
    const sessie = await vereisOpenKluis();
    const id = leesTekst(formulier, "id");
    const invoer = leesInvoer(formulier);
    const wisNotitie = formulier.get("wisNotitie") === "on";
    if (!invoer.titel) return { fout: "Vul een titel in, bijvoorbeeld Instagram." };
    if (invoer.url && !/^https?:\/\//i.test(invoer.url)) invoer.url = `https://${invoer.url}`;
    const verboden = vindVerbodenInKluis(invoer);
    if (verboden) return { fout: verboden };
    if (invoer.accountId && !(await db.kennisitem.findFirst({ where: { id: invoer.accountId, soort: "account" } }))) {
      return { fout: "Die accountpagina bestaat niet meer." };
    }

    const nu = new Date();
    if (id) {
      const vorige = await db.kluisitem.findUnique({ where: { id } });
      if (!vorige) return { fout: "Dit item bestaat niet meer." };
      // Leeg laten betekent: niet veranderen. Zo komt een oud wachtwoord nooit in het formulier.
      const nieuwWachtwoord = invoer.wachtwoord !== "";
      const nieuweNotitie = invoer.notitie !== "" || wisNotitie;
      await db.$transaction(async (tx) => {
        const { count } = await tx.kluisitem.updateMany({
          where: { id, versie: leesGeheelGetal(formulier, "versie") ?? -1 },
          data: {
            titel: invoer.titel,
            url: invoer.url,
            accountId: invoer.accountId,
            gebruikersnaam: versleutel(invoer.gebruikersnaam, "gebruikersnaam"),
            ...(nieuwWachtwoord
              ? { wachtwoord: versleutel(invoer.wachtwoord, "wachtwoord"), gewisseldOp: nu, gewisseldDoor: sessie.naam }
              : {}),
            ...(nieuweNotitie ? { notitie: versleutel(wisNotitie ? "" : invoer.notitie, "notitie") } : {}),
            bijgewerktDoor: sessie.naam,
            versie: { increment: 1 },
          },
        });
        if (count === 0) throw new Kluisfout("Iemand anders heeft dit intussen gewijzigd. Vernieuw de pagina.");
        await tx.kluisversie.create({
          data: {
            kluisitemId: id,
            titel: vorige.titel,
            gegevens: versleutelVersie(vorige),
            reden: "gewijzigd",
            vervangenDoor: sessie.naam,
          },
        });
        await logAudit(
          {
            gebruiker: sessie.naam,
            entiteit: "Kluis",
            entiteitId: id,
            actie: "gewijzigd",
            samenvatting: `Kluis: "${invoer.titel}" gewijzigd${nieuwWachtwoord ? " (nieuw wachtwoord)" : ""}`,
          },
          tx,
        );
      });
    } else {
      const nieuw = await db.$transaction(async (tx) => {
        const rij = await tx.kluisitem.create({
          data: {
            titel: invoer.titel,
            url: invoer.url,
            accountId: invoer.accountId,
            gebruikersnaam: versleutel(invoer.gebruikersnaam, "gebruikersnaam"),
            wachtwoord: versleutel(invoer.wachtwoord, "wachtwoord"),
            notitie: versleutel(invoer.notitie, "notitie"),
            gewisseldOp: invoer.wachtwoord ? nu : null,
            gewisseldDoor: invoer.wachtwoord ? sessie.naam : "",
            bijgewerktDoor: sessie.naam,
          },
        });
        await logAudit(
          { gebruiker: sessie.naam, entiteit: "Kluis", entiteitId: rij.id, actie: "toegevoegd", samenvatting: `Kluis: "${invoer.titel}" toegevoegd` },
          tx,
        );
        return rij;
      });
      revalidatePath("/koople", "layout");
      redirect(`${KLUIS}#${nieuw.id}`);
    }
    revalidatePath("/koople", "layout");
    redirect(`${KLUIS}#${id}`);
  });
}

export async function verwijderKluisitem(_staat: ActieStaat, formulier: FormData): Promise<ActieStaat> {
  return veilig(async () => {
    const sessie = await vereisOpenKluis();
    const id = leesTekst(formulier, "id");
    const rij = id ? await db.kluisitem.findUnique({ where: { id } }) : null;
    if (!rij) return { fout: "Dit item bestaat niet meer." };
    await db.$transaction(async (tx) => {
      await tx.kluisversie.create({
        data: { kluisitemId: rij.id, titel: rij.titel, gegevens: versleutelVersie(rij), reden: "verwijderd", vervangenDoor: sessie.naam },
      });
      await tx.kluisitem.delete({ where: { id: rij.id } });
      await logAudit(
        { gebruiker: sessie.naam, entiteit: "Kluis", entiteitId: rij.id, actie: "verwijderd", samenvatting: `Kluis: "${rij.titel}" verwijderd (terug te zetten)` },
        tx,
      );
    });
    revalidatePath("/koople", "layout");
    redirect(KLUIS);
  });
}

/** Zet een oude versie terug; wat er nu staat, wordt zelf ook bewaard. */
export async function zetKluisversieTerug(_staat: ActieStaat, formulier: FormData): Promise<ActieStaat> {
  return veilig(async () => {
    const sessie = await vereisOpenKluis();
    const versie = await db.kluisversie.findUnique({ where: { id: leesTekst(formulier, "id") ?? "" } });
    if (!versie) return { fout: "Deze versie bestaat niet meer." };
    const oud = JSON.parse(ontsleutel(versie.gegevens, "versie")) as Record<string, unknown>;
    const gegevens = {
      titel: String(oud.titel),
      url: String(oud.url ?? ""),
      gebruikersnaam: String(oud.gebruikersnaam),
      wachtwoord: String(oud.wachtwoord),
      notitie: String(oud.notitie),
      accountId: typeof oud.accountId === "string" ? oud.accountId : null,
      gewisseldOp: typeof oud.gewisseldOp === "string" ? new Date(oud.gewisseldOp) : null,
      gewisseldDoor: String(oud.gewisseldDoor ?? ""),
      bijgewerktDoor: sessie.naam,
    };
    await db.$transaction(async (tx) => {
      const nu = await tx.kluisitem.findUnique({ where: { id: versie.kluisitemId } });
      if (nu) {
        await tx.kluisversie.create({
          data: { kluisitemId: nu.id, titel: nu.titel, gegevens: versleutelVersie(nu), reden: "teruggezet", vervangenDoor: sessie.naam },
        });
        await tx.kluisitem.update({ where: { id: nu.id }, data: { ...gegevens, versie: { increment: 1 } } });
      } else {
        await tx.kluisitem.create({ data: { ...gegevens, id: versie.kluisitemId } });
      }
      await logAudit(
        {
          gebruiker: sessie.naam,
          entiteit: "Kluis",
          entiteitId: versie.kluisitemId,
          actie: "teruggezet",
          samenvatting: `Kluis: oude versie van "${versie.titel}" teruggezet`,
        },
        tx,
      );
    });
    revalidatePath("/koople", "layout");
    return { melding: `"${versie.titel}" is teruggezet.` };
  });
}

/** Vinkt af (of weer aan) dat het wachtwoord na de wissel is veranderd. */
export async function vinkGewisseld(_staat: ActieStaat, formulier: FormData): Promise<ActieStaat> {
  return veilig(async () => {
    const sessie = await vereisOpenKluis();
    const id = leesTekst(formulier, "id") ?? "";
    const aan = formulier.get("aan") === "ja";
    const rij = await db.kluisitem.findUnique({ where: { id }, select: { titel: true } });
    if (!rij) return { fout: "Dit item bestaat niet meer." };
    await db.kluisitem.update({
      where: { id },
      data: aan ? { gewisseldOp: new Date(), gewisseldDoor: sessie.naam } : { gewisseldOp: null, gewisseldDoor: "" },
    });
    await logAudit({
      gebruiker: sessie.naam,
      entiteit: "Kluis",
      entiteitId: id,
      actie: aan ? "gewisseld" : "wissel teruggedraaid",
      samenvatting: `Kluis: "${rij.titel}" ${aan ? "afgevinkt als veranderd na de wissel" : "weer op nog te doen gezet"}`,
    });
    revalidatePath("/koople", "layout");
    return {};
  });
}
