import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Plus } from "lucide-react";

import { Paginakop } from "@/components/paginakop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select, Veld } from "@/components/ui/input";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst, haalItems, type Item } from "@/lib/kennisbank/gegevens";
import { MAANDEN, lijstVan, soortVanPad, tekstVan } from "@/lib/kennisbank/soorten";
import { documentAdres, normaliseer } from "@/lib/kennisbank/tekst";
import { cn } from "@/lib/utils";

import { Opmaak } from "../markdown";

type Documentlijst = Awaited<ReturnType<typeof haalDocumentlijst>>;

export async function generateMetadata({ params }: PageProps<"/kennisbank/[soort]">): Promise<Metadata> {
  return { title: soortVanPad((await params).soort)?.meervoud ?? "Niet gevonden" };
}

export default async function Soortpagina({ params, searchParams }: PageProps<"/kennisbank/[soort]">) {
  await vereisBestuur();
  const soort = soortVanPad((await params).soort);
  if (!soort) notFound();
  const filters = await searchParams;
  const eerste = (naam: string) => (typeof filters[naam] === "string" ? (filters[naam] as string) : "");

  const [items, documenten, personen] = await Promise.all([
    haalItems(soort.sleutel),
    haalDocumentlijst(),
    soort.sleutel === "portefeuille" ? haalItems("persoon") : [],
  ]);
  const extra = { documenten, personen };

  return (
    <>
      <Paginakop
        titel={soort.meervoud}
        beschrijving={soort.uitleg}
        acties={
          <Button asChild>
            <Link href={`/kennisbank/${soort.pad}/nieuw`}>
              <Plus />
              Toevoegen
            </Link>
          </Button>
        }
      />
      {items.length === 0 ? (
        <Leeg titel="Nog niets toegevoegd" />
      ) : soort.sleutel === "persoon" ? (
        <Personen
          items={items}
          q={eerste("q")}
          organisatie={eerste("organisatie")}
          onderwerp={eerste("onderwerp")}
          {...extra}
        />
      ) : soort.sleutel === "kalender" ? (
        <Kalender items={items} {...extra} />
      ) : (
        <ul
          className={cn(
            "grid grid-cols-1 gap-4",
            soort.sleutel === "portefeuille" ? "lg:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {items.map((item) => (
            <Kaart key={item.id} item={item} {...extra} />
          ))}
        </ul>
      )}
    </>
  );
}

function Personen({
  items,
  q,
  organisatie,
  onderwerp,
  ...extra
}: {
  items: Item[];
  q: string;
  organisatie: string;
  onderwerp: string;
  documenten: Documentlijst;
  personen: Item[];
}) {
  const sorteer = (lijst: string[]) => [...new Set(lijst.filter(Boolean))].sort((a, b) => a.localeCompare(b, "nl"));
  const organisaties = sorteer(items.map((item) => tekstVan(item.velden, "organisatie")));
  const onderwerpen = sorteer(items.flatMap((item) => lijstVan(item.velden, "onderwerpen")));
  const term = normaliseer(q.trim());
  const gekozen = items.filter(
    (item) =>
      (!organisatie || tekstVan(item.velden, "organisatie") === organisatie) &&
      (!onderwerp || lijstVan(item.velden, "onderwerpen").includes(onderwerp)) &&
      (!term || normaliseer([item.titel, ...Object.values(item.velden).flat()].join(" ")).includes(term)),
  );

  return (
    <>
      <form className="mb-5 grid items-end gap-3 sm:grid-cols-[2fr_1.5fr_1.5fr_auto]">
        <Veld label="Zoek een persoon" htmlFor="q">
          <Input id="q" name="q" type="search" defaultValue={q} placeholder="Naam, rol of trefwoord" />
        </Veld>
        <Veld label="Organisatie" htmlFor="organisatie">
          <Select id="organisatie" name="organisatie" defaultValue={organisatie}>
            <option value="">Alle</option>
            {organisaties.map((naam) => (
              <option key={naam}>{naam}</option>
            ))}
          </Select>
        </Veld>
        <Veld label="Onderwerp" htmlFor="onderwerp">
          <Select id="onderwerp" name="onderwerp" defaultValue={onderwerp}>
            <option value="">Alle</option>
            {onderwerpen.map((naam) => (
              <option key={naam}>{naam}</option>
            ))}
          </Select>
        </Veld>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        {gekozen.length} van {items.length} personen
        {q || organisatie || onderwerp ? (
          <>
            {" · "}
            <Link href="/kennisbank/personen" className="underline">
              filter wissen
            </Link>
          </>
        ) : null}
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {gekozen.map((item) => (
          <Kaart key={item.id} item={item} {...extra} />
        ))}
      </ul>
    </>
  );
}

function Kalender({
  items,
  ...extra
}: {
  items: Item[];
  documenten: Documentlijst;
  personen: Item[];
}) {
  // Een bestuursjaar loopt van augustus tot en met juli.
  const volgorde = Array.from({ length: 12 }, (_, i) => ((i + 7) % 12) + 1);
  const inMaand = (maand: number) => items.filter((item) => lijstVan(item.velden, "maanden").includes(String(maand)));
  const zonder = items.filter((item) => lijstVan(item.velden, "maanden").length === 0);
  const gezien = new Set<string>();
  const blokken = [
    ...volgorde.map((maand) => ({ kop: MAANDEN[maand - 1], lijst: inMaand(maand) })),
    { kop: "Door het jaar heen", lijst: zonder },
  ].filter((blok) => blok.lijst.length > 0);

  return (
    <div className="space-y-8">
      {blokken.map((blok) => (
        <section key={blok.kop}>
          <h2 className="mb-3 border-b-2 border-[#F6C400] pb-1 text-lg font-semibold text-[#0A2A5E] first-letter:uppercase">
            {blok.kop}
          </h2>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {blok.lijst.map((item) => {
              // Iets dat in meer maanden valt, krijgt het anker maar één keer.
              const anker = !gezien.has(item.id);
              gezien.add(item.id);
              return <Kaart key={item.id} item={item} anker={anker} {...extra} />;
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Kaart({
  item,
  documenten,
  personen,
  anker = true,
}: {
  item: Item;
  documenten: Documentlijst;
  personen: Item[];
  anker?: boolean;
}) {
  const document = documenten.find((rij) => rij.slug === item.documentSlug);
  const linkVoor = (sleutel: string, waarde: string): string | undefined => {
    if (sleutel === "contacten") {
      const persoon = personen.find((rij) => rij.titel === waarde);
      return persoon ? `/kennisbank/personen#${persoon.id}` : undefined;
    }
    if (sleutel === "hoofdstukken") {
      const doel = documenten.find((rij) => rij.titel === waarde);
      return doel ? documentAdres(doel.slug) : undefined;
    }
    return undefined;
  };

  return (
    <li id={anker ? item.id : undefined} className="scroll-mt-4 rounded-xl target:ring-3 target:ring-[#F6C400]">
      <Card className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-[#0A2A5E]">{item.titel}</h3>
          <Link
            href={`/kennisbank/${item.soort.pad}/${item.id}`}
            aria-label={`${item.titel} bewerken`}
            title="Bewerken"
            className="-m-2 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Pencil className="size-4" aria-hidden />
          </Link>
        </div>
        <dl className="space-y-2 text-sm">
          {item.soort.velden.map((veld) => {
            if (veld.type === "maanden") return null;
            const waarde = item.velden[veld.sleutel];
            if (!waarde || waarde.length === 0) return null;
            return (
              <div key={veld.sleutel}>
                <dt className="text-xs font-medium text-muted-foreground">{veld.label}</dt>
                <dd className="[overflow-wrap:anywhere]">
                  {veld.sleutel === "onderwerpen" ? (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {lijstVan(item.velden, veld.sleutel).map((onderwerp) => (
                        <Badge key={onderwerp} variant="neutraal">
                          {onderwerp}
                        </Badge>
                      ))}
                    </span>
                  ) : Array.isArray(waarde) ? (
                    <ul className="list-disc pl-5 marker:text-[#0A2A5E]">
                      {waarde.map((regel, i) => {
                        const href = linkVoor(veld.sleutel, regel);
                        return (
                          <li key={i}>
                            {href ? (
                              <Link href={href} className="text-primary underline underline-offset-2">
                                {regel}
                              </Link>
                            ) : (
                              regel
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : veld.sleutel === "email" ? (
                    <a href={`mailto:${waarde}`} className="text-primary underline underline-offset-2">
                      {waarde}
                    </a>
                  ) : veld.type === "tekst" ? (
                    <Opmaak tekst={waarde} />
                  ) : (
                    waarde
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-auto pt-1 text-xs text-muted-foreground">
          {document ? (
            <Link href={documentAdres(document.slug, item.kop)} className="underline underline-offset-2">
              {document.titel}
              {item.kop ? ` › ${item.kop}` : ""}
            </Link>
          ) : (
            item.bron
          )}
          {item.stand ? `${document || item.bron ? " · " : ""}stand ${item.stand}` : ""}
        </p>
      </Card>
    </li>
  );
}
