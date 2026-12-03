import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Plus } from "lucide-react";

import { Paginakop } from "@/components/paginakop";
import { Button } from "@/components/ui/button";
import { Input, Select, Veld } from "@/components/ui/input";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { haalItems, type Item } from "@/lib/kennisbank/gegevens";
import { MAANDEN, isLijsttype, lijstVan, soortVanPad, tekstVan, type Soort, type Veldsoort } from "@/lib/kennisbank/soorten";
import { normaliseer } from "@/lib/kennisbank/tekst";
import { redenOmTeChecken } from "@/lib/kennisbank/versies";

import { OudAnker } from "./oud-anker";

export async function generateMetadata({ params }: PageProps<"/koople/[soort]">): Promise<Metadata> {
  return { title: soortVanPad((await params).soort)?.meervoud ?? "Niet gevonden" };
}

const sorteer = (lijst: string[]) => [...new Set(lijst.filter(Boolean))].sort((a, b) => a.localeCompare(b, "nl"));

/** Wat er in de lijst van één veld staat: kort, zonder opmaak. */
function kort(item: Item, veld: Veldsoort): string {
  if (veld.type === "maanden") return lijstVan(item.velden, veld.sleutel).map((m) => MAANDEN[Number(m) - 1]).join(", ");
  if (veld.type === "url") return tekstVan(item.velden, veld.sleutel).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const tekst = tekstVan(item.velden, veld.sleutel).replace(/[*_`#>[\]]/g, "");
  return tekst.length > 110 ? `${tekst.slice(0, 107)}…` : tekst;
}

export default async function Soortpagina({ params, searchParams }: PageProps<"/koople/[soort]">) {
  await vereisBestuur();
  const soort = soortVanPad((await params).soort);
  if (!soort) notFound();
  const zoekparams = await searchParams;
  const eerste = (naam: string) => (typeof zoekparams[naam] === "string" ? (zoekparams[naam] as string) : "");

  const items = await haalItems(soort.sleutel);
  const filtervelden = [
    ...soort.velden.filter((veld) => veld.filter),
    soort.velden.find((veld) => veld.sleutel === "tags")!,
  ];
  const keuzes = filtervelden.map((veld) => ({
    veld,
    gekozen: eerste(veld.sleutel),
    opties: veld.opties ?? sorteer(items.flatMap((item) => lijstVan(item.velden, veld.sleutel))),
  }));
  const q = eerste("q");
  const term = normaliseer(q.trim());
  const gekozen = items.filter(
    (item) =>
      keuzes.every(
        ({ veld, gekozen: waarde }) =>
          !waarde ||
          (isLijsttype(veld.type) ? lijstVan(item.velden, veld.sleutel).includes(waarde) : tekstVan(item.velden, veld.sleutel) === waarde),
      ) && (!term || normaliseer([item.titel, ...Object.values(item.velden).flat()].join(" ")).includes(term)),
  );
  const gefilterd = Boolean(q) || keuzes.some((k) => k.gekozen);
  const kolommen = soort.velden.filter((veld) => veld.inLijst).slice(0, 3);
  const adressen = Object.fromEntries(items.map((item) => [item.id, item.href]));

  return (
    <>
      <OudAnker adressen={adressen} />
      <Paginakop
        titel={soort.meervoud}
        beschrijving={soort.uitleg}
        acties={
          <Button asChild>
            <Link href={`/koople/${soort.pad}/nieuw`}>
              <Plus />
              Pagina toevoegen
            </Link>
          </Button>
        }
      />
      {items.length === 0 ? (
        <Leeg titel="Nog niets toegevoegd" />
      ) : (
        <>
          <form className="mb-4 grid items-end gap-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
            <Veld label="Zoek in deze lijst" htmlFor="q">
              <Input id="q" name="q" type="search" defaultValue={q} placeholder={`${soort.titelLabel} of trefwoord`} />
            </Veld>
            {keuzes
              .filter(({ opties }) => opties.length > 0)
              .map(({ veld, gekozen: waarde, opties }) => (
                <Veld key={veld.sleutel} label={veld.filterLabel ?? veld.label} htmlFor={veld.sleutel}>
                  <Select id={veld.sleutel} name={veld.sleutel} defaultValue={waarde}>
                    <option value="">Alle</option>
                    {opties.map((optie) => (
                      <option key={optie}>{optie}</option>
                    ))}
                  </Select>
                </Veld>
              ))}
            <Button type="submit" variant="outline">
              Filter
            </Button>
          </form>
          <p className="mb-3 text-sm text-muted-foreground" role="status">
            {gekozen.length} van {items.length}
            {gefilterd ? (
              <>
                {" · "}
                <Link href={`/koople/${soort.pad}`} className="underline">
                  filter wissen
                </Link>
              </>
            ) : null}
          </p>
          {soort.sleutel === "kalender" && !gefilterd ? (
            <Kalender soort={soort} items={gekozen} kolommen={kolommen} />
          ) : (
            <Tabel soort={soort} items={gekozen} kolommen={kolommen} />
          )}
        </>
      )}
    </>
  );
}

function Tabel({ soort, items, kolommen }: { soort: Soort; items: Item[]; kolommen: Veldsoort[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">Niets gevonden met dit filter.</p>;
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-sm sm:block">
        <table className="w-full text-sm">
          <thead className="bg-[#0A2A5E] text-left text-white">
            <tr>
              <th className="px-4 py-2 font-semibold">{soort.titelLabel}</th>
              {kolommen.map((veld) => (
                <th key={veld.sleutel} className="px-4 py-2 font-semibold">
                  {veld.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-[#EAF3FB]">
                <td className="px-4 py-2 align-top">
                  <Titel item={item} />
                </td>
                {kolommen.map((veld) => (
                  <td key={veld.sleutel} className="px-4 py-2 align-top text-foreground/85 [overflow-wrap:anywhere]">
                    {kort(item, veld)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card sm:hidden">
        {items.map((item) => (
          <li key={item.id} className="px-4 py-2.5">
            <Titel item={item} />
            <p className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {kolommen.map((veld) => kort(item, veld)).filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Titel({ item }: { item: Item }) {
  const check = redenOmTeChecken({ ...item, soort: item.soort.sleutel });
  return (
    <span className="inline-flex items-center gap-1.5">
      <Link href={item.href} className="font-medium text-[#1A4C8B] hover:underline">
        {item.titel}
      </Link>
      {check ? (
        <span title={`Check of dit nog klopt: ${check}`}>
          <AlertTriangle className="size-3.5 text-warning-foreground" aria-hidden />
          <span className="sr-only">Check of dit nog klopt</span>
        </span>
      ) : null}
    </span>
  );
}

function Kalender({ soort, items, kolommen }: { soort: Soort; items: Item[]; kolommen: Veldsoort[] }) {
  // Een bestuursjaar loopt van augustus tot en met juli.
  const volgorde = Array.from({ length: 12 }, (_, i) => ((i + 7) % 12) + 1);
  const inMaand = (maand: number) => items.filter((item) => lijstVan(item.velden, "maanden").includes(String(maand)));
  const blokken = [
    ...volgorde.map((maand) => ({ kop: MAANDEN[maand - 1], lijst: inMaand(maand) })),
    { kop: "Door het jaar heen", lijst: items.filter((item) => lijstVan(item.velden, "maanden").length === 0) },
  ].filter((blok) => blok.lijst.length > 0);
  const zonderMaanden = kolommen.filter((veld) => veld.type !== "maanden");
  return (
    <div className="space-y-6">
      {blokken.map((blok) => (
        <section key={blok.kop}>
          <h2 className="mb-2 border-b-2 border-[#F6C400] pb-1 text-lg font-semibold text-[#0A2A5E] first-letter:uppercase">
            {blok.kop}
          </h2>
          <Tabel soort={soort} items={blok.lijst} kolommen={zonderMaanden} />
        </section>
      ))}
    </div>
  );
}
