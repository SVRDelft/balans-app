// Hulpjes voor de tekst van de kennisbank. Geen server, geen database.

/**
 * Kleine letters, zonder accenten, en precies even lang als het origineel:
 * een plek die je hierin vindt, klopt dan ook in de echte tekst.
 */
export function normaliseer(tekst: string): string {
  let uit = "";
  for (let i = 0; i < tekst.length; i++) {
    uit += tekst[i].normalize("NFD")[0].toLowerCase()[0];
  }
  return uit;
}

export function maakSlug(tekst: string): string {
  return tekst
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

/** Haalt de opmaaktekens uit markdown, voor zoeken en voor een stukje tekst. */
export function zonderOpmaak(markdown: string): string {
  return markdown
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|?[\s:|-]{6,}\|?\s*$/gm, " ")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*`~]+/g, "")
    .replace(/(\s*\|\s*)+/g, " · ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface Kop {
  niveau: number;
  tekst: string;
  id: string;
}

export interface Deel {
  kop: Kop | null;
  inhoud: string;
}

/** Knipt een document in delen per kopje; elk kopje krijgt een uniek id. */
export function knipOpKoppen(markdown: string): Deel[] {
  const delen: Deel[] = [];
  const gebruikt = new Map<string, number>();
  let kop: Kop | null = null;
  let regels: string[] = [];
  let inCode = false;

  const sluit = () => {
    if (kop || regels.join("").trim()) delen.push({ kop, inhoud: regels.join("\n") });
    regels = [];
  };

  for (const regel of markdown.replace(/\r\n/g, "\n").split("\n")) {
    if (/^\s*```/.test(regel)) inCode = !inCode;
    const treffer = inCode ? null : /^(#{1,6})\s+(.+?)\s*#*$/.exec(regel);
    if (!treffer) {
      regels.push(regel);
      continue;
    }
    sluit();
    const tekst = zonderOpmaak(treffer[2]);
    const basis = maakSlug(tekst) || "deel";
    const aantal = gebruikt.get(basis) ?? 0;
    gebruikt.set(basis, aantal + 1);
    kop = { niveau: treffer[1].length, tekst, id: aantal ? `${basis}-${aantal + 1}` : basis };
  }
  sluit();
  return delen;
}

export const koppenVan = (markdown: string): Kop[] =>
  knipOpKoppen(markdown).flatMap((deel) => (deel.kop ? [deel.kop] : []));

/** Adres van een document, met het kopje erbij als dat is opgegeven. */
export function documentAdres(slug: string, kop = ""): string {
  const anker = maakSlug(kop);
  return `/kennisbank/documenten/${slug}${anker ? `#${anker}` : ""}`;
}
