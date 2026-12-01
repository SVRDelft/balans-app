import Link from "next/link";

import { Paginakop } from "@/components/paginakop";
import { Melding } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { haalZoekstukken, telKennisbank } from "@/lib/kennisbank/gegevens";
import { zoek } from "@/lib/kennisbank/zoeken";

import { Zoeker } from "./zoeker";

export default async function KennisbankZoeken({ searchParams }: PageProps<"/kennisbank">) {
  await vereisBestuur();
  const { q } = await searchParams;
  const vraag = typeof q === "string" ? q.trim().slice(0, 100) : "";

  const [telling, treffers] = await Promise.all([
    telKennisbank(),
    vraag.length >= 2 ? haalZoekstukken().then((stukken) => zoek(stukken, vraag)) : [],
  ]);
  const leeg = telling.documenten === 0 && telling.soorten.every(({ aantal }) => aantal === 0);

  return (
    <>
      <Paginakop
        titel="Zoeken in de kennisbank"
        beschrijving="Alles van de overdracht: wie is wie, wat hoort bij welke functie, wat komt elk jaar terug."
      />
      {leeg ? (
        <Melding titel="De kennisbank is nog leeg" className="mb-6">
          <p>
            Lees het importbestand in bij{" "}
            <Link href="/kennisbank/geschiedenis" className="underline">
              Beheer
            </Link>
            , of voeg met de hand iets toe op een van de tabbladen.
          </p>
        </Melding>
      ) : null}
      <Zoeker beginvraag={vraag} begintreffers={treffers}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {telling.soorten.map(({ soort, aantal }) => (
            <Tegel key={soort.pad} href={`/kennisbank/${soort.pad}`} titel={soort.meervoud} aantal={aantal}>
              {soort.uitleg}
            </Tegel>
          ))}
          <Tegel href="/kennisbank/documenten" titel="Documenten" aantal={telling.documenten}>
            De hoofdstukken van de overdracht en stukken van eerdere besturen, om te lezen en bij te werken.
          </Tegel>
        </ul>
      </Zoeker>
    </>
  );
}

function Tegel({
  href,
  titel,
  aantal,
  children,
}: {
  href: string;
  titel: string;
  aantal: number;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="block h-full rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-[#0A2A5E]/40 hover:bg-[#EAF3FB]"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-semibold text-[#0A2A5E]">{titel}</span>
          <span className="cijfers text-sm text-muted-foreground">{aantal}</span>
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{children}</span>
      </Link>
    </li>
  );
}
