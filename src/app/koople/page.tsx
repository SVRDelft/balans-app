import Link from "next/link";
import { CalendarRange, Clock, Tags } from "lucide-react";

import { Melding } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { formatteerTijdstempel } from "@/lib/datum";
import { haalRecent, haalZoekstukken, telKoople } from "@/lib/kennisbank/gegevens";
import { MAANDEN, lijstVan, tekstVan } from "@/lib/kennisbank/soorten";
import { zoek } from "@/lib/kennisbank/zoeken";

import { Zoeker } from "./zoeker";

/** De maand van vandaag in Nederland (1-12). */
function maandNu(): number {
  return Number(new Intl.DateTimeFormat("nl-NL", { month: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date()));
}

export default async function KoopleStart({ searchParams }: PageProps<"/koople">) {
  await vereisBestuur();
  const { q } = await searchParams;
  const vraag = typeof q === "string" ? q.trim().slice(0, 100) : "";

  const [telling, recent, treffers] = await Promise.all([
    telKoople(),
    haalRecent(10),
    vraag.length >= 2 ? haalZoekstukken().then((stukken) => zoek(stukken, vraag)) : [],
  ]);
  const leeg = telling.documenten === 0 && telling.items.length === 0;

  const deze = maandNu();
  const volgende = (deze % 12) + 1;
  const maandmomenten = [deze, volgende].map((maand) => ({
    maand,
    momenten: telling.items.filter(
      (item) => item.soort.sleutel === "kalender" && lijstVan(item.velden, "maanden").includes(String(maand)),
    ),
  }));

  return (
    <Zoeker beginvraag={vraag} begintreffers={treffers}>
      {leeg ? (
        <Melding titel="Koople is nog leeg" className="mx-auto mb-6 max-w-2xl">
          <p>
            Lees het importbestand in bij{" "}
            <Link href="/koople/beheer" className="underline">
              Beheer
            </Link>
            , of voeg met de hand een pagina toe via een van de tabbladen.
          </p>
        </Melding>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-3">
        <Blok titel="Deze maand" icoon={<CalendarRange className="size-4" aria-hidden />}>
          {maandmomenten.map(({ maand, momenten }) => (
            <div key={maand} className="mb-3 last:mb-0">
              <h3 className="mb-1 text-sm font-semibold first-letter:uppercase">{MAANDEN[maand - 1]}</h3>
              {momenten.length === 0 ? (
                <p className="text-sm text-muted-foreground">Niets in de jaarkalender.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {momenten.map((item) => (
                    <li key={item.id}>
                      <Link href={item.href} className="text-[#1A4C8B] hover:underline">
                        {item.titel}
                      </Link>
                      {tekstVan(item.velden, "wanneer") ? (
                        <span className="text-muted-foreground"> · {tekstVan(item.velden, "wanneer")}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          <Link href="/koople/jaarkalender" className="mt-2 inline-block text-sm underline underline-offset-2">
            Hele jaarkalender
          </Link>
        </Blok>
        <Blok titel="Recent gewijzigd" icoon={<Clock className="size-4" aria-hidden />}>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nog niets.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {recent.map((wijziging) => (
                <li key={wijziging.href}>
                  <Link href={wijziging.href} className="text-[#1A4C8B] hover:underline">
                    {wijziging.titel}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {wijziging.soort} · {formatteerTijdstempel(wijziging.op)}
                    {wijziging.door ? ` door ${wijziging.door}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Blok>
        <Blok titel="Categorieën" icoon={<Tags className="size-4" aria-hidden />}>
          <ul className="divide-y divide-border text-sm">
            {telling.soorten.map(({ soort, aantal }) => (
              <li key={soort.pad}>
                <Link href={`/koople/${soort.pad}`} className="flex min-h-9 items-center justify-between gap-3 hover:text-[#1A4C8B] hover:underline">
                  {soort.meervoud}
                  <span className="cijfers text-muted-foreground">{aantal}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/koople/documenten" className="flex min-h-9 items-center justify-between gap-3 hover:text-[#1A4C8B] hover:underline">
                Documenten
                <span className="cijfers text-muted-foreground">{telling.documenten}</span>
              </Link>
            </li>
          </ul>
          {telling.tags.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {telling.tags.map(([tag, aantal]) => (
                <Link
                  key={tag}
                  href={`/koople/categorie/${encodeURIComponent(tag)}`}
                  className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs hover:border-[#0A2A5E]/40"
                >
                  {tag} <span className="text-muted-foreground">{aantal}</span>
                </Link>
              ))}
            </div>
          ) : null}
        </Blok>
      </div>
      <p className="mt-8 text-center text-xs text-muted-foreground">
        Tip: druk op <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono">/</kbd> om te zoeken.
      </p>
    </Zoeker>
  );
}

function Blok({ titel, icoon, children }: { titel: string; icoon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 border-b-2 border-[#F6C400] pb-1.5 font-semibold text-[#0A2A5E]">
        {icoon}
        {titel}
      </h2>
      {children}
    </section>
  );
}
