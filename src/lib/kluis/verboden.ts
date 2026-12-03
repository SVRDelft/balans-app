// Wat niet in de kluis hoort, ook al is hij versleuteld: bankrekeningnummers,
// burgerservicenummers, nummers van identiteitsbewijzen en pincodes. Die zijn
// persoonlijk, horen bij één bestuurder en gaan niet over bij de wissel.
//
// Het wachtwoord zelf controleren we niet op vorm: een willekeurig wachtwoord
// kan toevallig op zo'n nummer lijken. Wel de titel, de gebruikersnaam en de
// notitie, en woorden die zeggen wat het is.

function klopIban(iban: string): boolean {
  const schoon = iban.replace(/\s/g, "").toUpperCase();
  const omgedraaid = schoon.slice(4) + schoon.slice(0, 4);
  let rest = 0;
  for (const teken of omgedraaid) {
    const waarde = /[A-Z]/.test(teken) ? String(teken.charCodeAt(0) - 55) : teken;
    for (const cijfer of waarde) rest = (rest * 10 + Number(cijfer)) % 97;
  }
  return rest === 1;
}

/** Elfproef van een BSN. */
function klopBsn(nummer: string): boolean {
  if (!/^\d{9}$/.test(nummer)) return false;
  const som = [...nummer].reduce((totaal, cijfer, i) => totaal + Number(cijfer) * (i === 8 ? -1 : 9 - i), 0);
  return som !== 0 && som % 11 === 0;
}

export interface Kluisinvoer {
  titel: string;
  gebruikersnaam: string;
  wachtwoord: string;
  notitie: string;
  url: string;
}

/** Waarom dit niet in de kluis mag, of niets. Noemt nooit de waarde zelf. */
export function vindVerbodenInKluis(invoer: Kluisinvoer): string | undefined {
  const tekst = [invoer.titel, invoer.gebruikersnaam, invoer.notitie, invoer.url].join("\n");
  const melding = (wat: string) => `${wat} horen niet in de kluis. Die zijn persoonlijk en gaan niet over bij de wissel.`;

  if (/\b[A-Z]{2}\d{2} ?[A-Z]{4}(?: ?\d){10}\b/i.test(tekst)) return melding("IBAN's");
  for (const [treffer] of tekst.matchAll(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/gi)) {
    if (klopIban(treffer)) return melding("IBAN's");
  }
  if (/\b(?:bsn|burgerservicenummer)\b/i.test(tekst)) return melding("BSN's");
  for (const [treffer] of tekst.matchAll(/\b\d{9}\b/g)) {
    if (klopBsn(treffer)) return melding("BSN's");
  }
  if (/\b(?:paspoort|id-?kaart|identiteitskaart|identiteitsbewijs|rijbewijs|documentnummer)/i.test(tekst)) {
    return melding("Nummers van identiteitsbewijzen");
  }
  if (/\bpin(?:code|-code|nummer)?\b/i.test(tekst) || /\bpinpas\b/i.test(tekst)) return melding("Pincodes");
  // Een wachtwoord van alleen 4 tot 6 cijfers is vrijwel altijd een pincode.
  if (/^\d{4,6}$/.test(invoer.wachtwoord.trim())) return melding("Pincodes");
  return undefined;
}
