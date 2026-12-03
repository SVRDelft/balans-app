import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatteerTijdstempel } from "@/lib/datum";
import { nieuwAdres, type Linkindex } from "@/lib/kennisbank/links";
import { MAANDEN, isLeeg, lijstVan, type Velden, type Veldsoort } from "@/lib/kennisbank/soorten";
import { telLink } from "@/lib/kennisbank/telefoon";

import { KopieerKnop } from "./knoppen";
import { Opmaak, Regel } from "./markdown";

// Bouwstenen van een wikipagina: infobox, velden, links en de voettekst.

const STATUSKLEUR: Record<string, "goed" | "neutraal" | "waarschuwing" | "fout"> = {
  actief: "goed",
  vertrokken: "neutraal",
  check: "waarschuwing",
  afgeschaft: "neutraal",
};

/** Velden in de infobox: kort en vast. De rest staat in de tekst. */
export const inInfobox = (veld: Veldsoort) =>
  ["regel", "email", "telefoon", "url", "keuze", "maanden"].includes(veld.type);

export function Verwijzinglink({ titel, doel, index }: { titel: string; doel?: string; index: Linkindex }) {
  const pagina = index.vind(titel, doel);
  return pagina ? (
    <Link href={pagina.href} className="text-primary underline underline-offset-2">
      {titel}
    </Link>
  ) : (
    <Link
      href={nieuwAdres(titel, doel)}
      className="text-[#B42318] underline decoration-dotted underline-offset-2"
      title="Deze pagina bestaat nog niet; klik om hem aan te maken"
    >
      {titel}
    </Link>
  );
}

/** De waarde van één veld, op de manier die bij het type past. */
export function Veldwaarde({ veld, velden, index }: { veld: Veldsoort; velden: Velden; index: Linkindex }) {
  const waarde = velden[veld.sleutel];
  const tekst = Array.isArray(waarde) ? "" : (waarde ?? "");
  switch (veld.type) {
    case "email":
      return (
        <span className="inline-flex flex-wrap items-center gap-x-1">
          <a href={`mailto:${tekst}`} className="text-primary underline underline-offset-2 [overflow-wrap:anywhere]">
            {tekst}
          </a>
          <KopieerKnop tekst={tekst} label={veld.label} />
        </span>
      );
    case "telefoon":
      return (
        <span className="inline-flex flex-wrap items-center gap-x-1">
          <a href={telLink(tekst)} className="text-primary underline underline-offset-2 whitespace-nowrap">
            {tekst}
          </a>
          <KopieerKnop tekst={tekst} label={veld.label} />
        </span>
      );
    case "url":
      return (
        <a href={tekst} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 [overflow-wrap:anywhere]">
          {tekst.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
        </a>
      );
    case "keuze":
      return <Badge variant={STATUSKLEUR[tekst] ?? "neutraal"}>{tekst}</Badge>;
    case "maanden":
      return <span className="first-letter:uppercase">{lijstVan(velden, veld.sleutel).map((m) => MAANDEN[Number(m) - 1]).join(", ")}</span>;
    case "tekst":
    case "markdown":
      return <Opmaak tekst={tekst} index={index} />;
    case "verwijzing":
      return (
        <ul className="list-disc space-y-0.5 pl-5 marker:text-[#0A2A5E]">
          {lijstVan(velden, veld.sleutel).map((titel) => (
            <li key={titel}>
              <Verwijzinglink titel={titel} doel={veld.doel} index={index} />
            </li>
          ))}
        </ul>
      );
    case "checklist":
      return (
        <ul className="space-y-1.5">
          {lijstVan(velden, veld.sleutel).map((stap, i) => (
            <li key={i} className="flex items-start gap-2">
              <span aria-hidden className="mt-0.5 inline-block size-4 shrink-0 rounded border-2 border-[#0A2A5E]/50" />
              <span>
                <Regel tekst={stap} index={index} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "lijst":
      return (
        <ul className="list-disc space-y-1 pl-5 marker:text-[#0A2A5E]">
          {lijstVan(velden, veld.sleutel).map((regel, i) => (
            <li key={i}>
              <Regel tekst={regel} index={index} />
            </li>
          ))}
        </ul>
      );
    default:
      return <Regel tekst={tekst} index={index} />;
  }
}

export function Infobox({
  titel,
  soortnaam,
  velden,
  veldsoorten,
  index,
  extra,
}: {
  titel: string;
  soortnaam: string;
  velden: Velden;
  veldsoorten: Veldsoort[];
  index: Linkindex;
  extra?: { label: string; inhoud: React.ReactNode }[];
}) {
  const rijen = [
    ...veldsoorten
      .filter((veld) => inInfobox(veld) && !isLeeg(velden[veld.sleutel]))
      .map((veld) => ({ label: veld.label, inhoud: <Veldwaarde veld={veld} velden={velden} index={index} /> })),
    ...(extra ?? []),
  ];
  return (
    <aside aria-label={`Gegevens van ${titel}`} className="overflow-hidden rounded-xl border border-[#0A2A5E]/20 bg-[#F5F9FC] text-sm shadow-sm print:break-inside-avoid">
      <div className="bg-[#0A2A5E] px-4 py-2.5 text-white">
        <p className="font-semibold">{titel}</p>
        <p className="text-xs text-[#CFE2F3] first-letter:uppercase">{soortnaam}</p>
      </div>
      {rijen.length === 0 ? (
        <p className="px-4 py-3 text-muted-foreground">Nog geen vaste gegevens.</p>
      ) : (
        <dl className="divide-y divide-[#0A2A5E]/10">
          {rijen.map((rij) => (
            <div key={rij.label} className="grid grid-cols-[7.5rem_1fr] gap-2 px-4 py-2">
              <dt className="font-medium text-[#0A2A5E]">{rij.label}</dt>
              <dd className="min-w-0">{rij.inhoud}</dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  );
}

export function Sectie({ titel, children, id }: { titel: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-7 first:mt-0 print:break-inside-avoid">
      <h2 className="mb-2 border-b-2 border-[#CFE2F3] pb-1 text-lg font-semibold text-[#0A2A5E]">{titel}</h2>
      {children}
    </section>
  );
}

export function CheckWaarschuwing({ reden }: { reden?: string }) {
  if (!reden) return null;
  return (
    <p className="mb-5 flex items-start gap-2 rounded-lg border border-warning/45 bg-warning/12 px-4 py-2.5 text-sm" role="note">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden />
      <span>
        <strong>Check of dit nog klopt.</strong> {reden} Klopt het, pas dan de stand aan bij Bewerken.
      </span>
    </p>
  );
}

export function Laatstgewijzigd({ op, door }: { op: Date; door: string }) {
  return (
    <>
      Laatst gewijzigd op {formatteerTijdstempel(op)}
      {door ? ` door ${door}` : ""}
    </>
  );
}

export function Kruimelpad({ delen }: { delen: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Kruimelpad" className="niet-afdrukken mb-2 text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1">
        {delen.map((deel, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 ? <span aria-hidden>›</span> : null}
            {deel.href ? (
              <Link href={deel.href} className="hover:underline">
                {deel.label}
              </Link>
            ) : (
              <span aria-current="page">{deel.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
