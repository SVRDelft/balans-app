import type { Metadata } from "next";
import Link from "next/link";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { nieuwAdres } from "@/lib/kennisbank/links";
import { SOORTEN } from "@/lib/kennisbank/soorten";

export const metadata: Metadata = { title: "Pagina aanmaken" };

/** Hier kom je via een rode link: een pagina die nog niet bestaat. Kies wat het is. */
export default async function PaginaAanmaken({ searchParams }: PageProps<"/koople/nieuw">) {
  await vereisBestuur();
  const { titel: ruw } = await searchParams;
  const titel = typeof ruw === "string" ? ruw.trim().slice(0, 180) : "";

  return (
    <>
      <Paginakop
        titel={titel ? `"${titel}" bestaat nog niet` : "Pagina aanmaken"}
        beschrijving="Wat voor pagina wordt het?"
      />
      <ul className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        {[...SOORTEN.map((soort) => ({ doel: soort.sleutel, naam: soort.enkelvoud, uitleg: soort.uitleg })), {
          doel: "document",
          naam: "document",
          uitleg: "Een lange tekst met hoofdstukken, zoals een deel van de overdracht.",
        }].map((keuze) => (
          <li key={keuze.doel}>
            <Link
              href={nieuwAdres(titel, keuze.doel)}
              className="block h-full rounded-xl border border-border bg-card p-4 shadow-sm hover:border-[#0A2A5E]/40 hover:bg-[#EAF3FB]"
            >
              <span className="font-semibold text-[#0A2A5E] first-letter:uppercase">{keuze.naam}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{keuze.uitleg}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
