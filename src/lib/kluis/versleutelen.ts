import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// De kluis versleutelt gebruikersnaam, wachtwoord en notitie met AES-256-GCM.
// De sleutel staat alleen in de omgevingsvariabele KLUIS_SLEUTEL (in Plesk),
// nooit in de database of de repository. Wie alleen de database heeft (een
// back-up, een SQL-export), kan de waarden dus niet lezen.
//
// Opslagvorm: "v1:" + base64(iv 12 bytes | tag 16 bytes | versleutelde tekst).
// Het veld zit als extra gegeven in de versleuteling: een wachtwoord kan niet
// ongemerkt naar de plek van de gebruikersnaam worden verplaatst.

const VERSIE = "v1";

export type Sleutelstatus = "ok" | "ontbreekt" | "ongeldig";

/** 64 hexadecimale tekens of 32 bytes in base64. Anders niets. */
export function leesSleutel(waarde: string | undefined = process.env.KLUIS_SLEUTEL): Buffer | null {
  const schoon = waarde?.trim();
  if (!schoon) return null;
  if (/^[0-9a-f]{64}$/i.test(schoon)) return Buffer.from(schoon, "hex");
  if (/^[A-Za-z0-9+/_-]{43}=?$/.test(schoon)) {
    const bytes = Buffer.from(schoon.replace(/-/g, "+").replace(/_/g, "/"), "base64");
    if (bytes.length === 32) return bytes;
  }
  return null;
}

export function sleutelstatus(waarde: string | undefined = process.env.KLUIS_SLEUTEL): Sleutelstatus {
  if (!waarde?.trim()) return "ontbreekt";
  return leesSleutel(waarde) ? "ok" : "ongeldig";
}

/** Gooit als er geen bruikbare sleutel is. De melding noemt nooit de sleutel zelf. */
export function haalSleutel(): Buffer {
  const sleutel = leesSleutel();
  if (!sleutel) {
    throw new Error(
      sleutelstatus() === "ontbreekt"
        ? "De kluis staat uit: KLUIS_SLEUTEL ontbreekt."
        : "De kluis staat uit: KLUIS_SLEUTEL heeft niet de goede vorm (64 hexadecimale tekens).",
    );
  }
  return sleutel;
}

const aad = (veld: string) => Buffer.from(`svr-kluis:${veld}`, "utf8");

export function versleutel(tekst: string, veld: string, sleutel: Buffer = haalSleutel()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sleutel, iv);
  cipher.setAAD(aad(veld));
  const versleuteld = Buffer.concat([cipher.update(tekst, "utf8"), cipher.final()]);
  return `${VERSIE}:${Buffer.concat([iv, cipher.getAuthTag(), versleuteld]).toString("base64")}`;
}

/** Gooit bij een verkeerde sleutel of een aangepaste waarde; de melding bevat geen inhoud. */
export function ontsleutel(opgeslagen: string, veld: string, sleutel: Buffer = haalSleutel()): string {
  const [versie, inhoud] = opgeslagen.split(":", 2);
  if (versie !== VERSIE || !inhoud) throw new Error("Onbekende vorm van een kluiswaarde.");
  const bytes = Buffer.from(inhoud, "base64");
  if (bytes.length < 28) throw new Error("Kapotte kluiswaarde.");
  try {
    const decipher = createDecipheriv("aes-256-gcm", sleutel, bytes.subarray(0, 12));
    decipher.setAAD(aad(veld));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Deze kluiswaarde past niet bij KLUIS_SLEUTEL. Is de sleutel veranderd?");
  }
}

// Het kluiskoekje: tien minuten open na het opnieuw invoeren van je wachtwoord.
// Ondertekend met een sleutel die van KLUIS_SLEUTEL is afgeleid.

export const KLUIS_COOKIE = "svr_kluis";
export const KLUIS_OPEN_MS = 10 * 60 * 1000;

const koekjessleutel = (sleutel: Buffer) => createHmac("sha256", sleutel).update("svr-kluis-cookie").digest();

export function maakKluiskoekje(gebruikerId: string, nu = Date.now(), sleutel: Buffer = haalSleutel()): string {
  const inhoud = Buffer.from(JSON.stringify({ g: gebruikerId, t: nu + KLUIS_OPEN_MS })).toString("base64url");
  const handtekening = createHmac("sha256", koekjessleutel(sleutel)).update(inhoud).digest("base64url");
  return `${inhoud}.${handtekening}`;
}

/** Tot wanneer de kluis open is voor deze persoon, of niets. */
export function leesKluiskoekje(
  waarde: string | undefined,
  gebruikerId: string,
  nu = Date.now(),
  sleutel: Buffer | null = leesSleutel(),
): number | null {
  if (!waarde || !sleutel) return null;
  const [inhoud, handtekening] = waarde.split(".");
  if (!inhoud || !handtekening) return null;
  const verwacht = createHmac("sha256", koekjessleutel(sleutel)).update(inhoud).digest();
  const gekregen = Buffer.from(handtekening, "base64url");
  if (gekregen.length !== verwacht.length || !timingSafeEqual(gekregen, verwacht)) return null;
  try {
    const { g, t } = JSON.parse(Buffer.from(inhoud, "base64url").toString("utf8")) as { g: unknown; t: unknown };
    if (g !== gebruikerId || typeof t !== "number" || t <= nu) return null;
    return t;
  } catch {
    return null;
  }
}

/** Een sterk wachtwoord om voor te stellen. */
export function maakSterkWachtwoord(lengte = 20): string {
  const tekens = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_.!?";
  const bytes = randomBytes(lengte * 2);
  let uit = "";
  for (const byte of bytes) {
    // Alleen bytes die eerlijk verdeeld op een teken vallen.
    if (byte < 256 - (256 % tekens.length)) uit += tekens[byte % tekens.length];
    if (uit.length === lengte) break;
  }
  return uit.length === lengte ? uit : maakSterkWachtwoord(lengte);
}
