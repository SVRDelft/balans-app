// De kennisbank mag nooit wachtwoorden, pincodes, IBAN's of BSN's bevatten. Dit
// is een vangnet bij het opslaan en importeren, geen garantie.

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

/** Omschrijft wat er niet in mag staan, of niets. Nooit de waarde zelf. */
export function vindGeheim(tekst: string): string | undefined {
  // Een Nederlandse IBAN herkennen we aan de vorm; andere alleen als ze kloppen.
  if (/\bNL ?\d{2} ?[A-Z]{4}(?: ?\d){10}\b/i.test(tekst)) return "een IBAN";
  for (const [treffer] of tekst.matchAll(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g)) {
    if (klopIban(treffer)) return "een IBAN";
  }
  // "Wachtwoord: abc" of "pincode = 1234"; uitleg óver wachtwoorden mag gewoon.
  if (
    /\b(?:wachtwoord|password|inlogcode|toegangscode|activatiecode)\**\s*(?:is\s*)?[:=]\**\s*[^\s|*<[(]{3,}/i.test(tekst)
  ) {
    return "een wachtwoord of code";
  }
  if (/\b(?:pin|pincode)\**\s*(?:is\s*)?[:=]?\**\s*\d{4,6}\b/i.test(tekst)) return "een pincode";
  if (/\b(?:BSN|burgerservicenummer)\W{0,12}\d{8,9}\b/i.test(tekst)) return "een BSN";
  return undefined;
}

/** Mobiele nummers horen niet bij personen: dat zijn bijna altijd studenten. */
export const heeftMobielNummer = (tekst: string): boolean =>
  /(?:\+31|\b0031|\b0)[\s-]?(?:\(0\))?[\s-]?6(?:[\s-]?\d){8}\b/.test(tekst);
