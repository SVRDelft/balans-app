import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { History, LockKeyhole, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst, haalItemOpSlug, haalSamenhang } from "@/lib/kennisbank/gegevens";
import { genoemdIn } from "@/lib/kennisbank/links";
import { isLeeg, lijstVan, soortVanPad } from "@/lib/kennisbank/soorten";
import { documentAdres } from "@/lib/kennisbank/tekst";
import { redenOmTeChecken } from "@/lib/kennisbank/versies";
import { haalKluistitels } from "@/lib/kluis/titels";

import { AfdrukKnop } from "../../knoppen";
import { Documenttekst } from "../../markdown";
import {
  CheckWaarschuwing,
  Infobox,
  Kruimelpad,
  Laatstgewijzigd,
  Sectie,
  Veldwaarde,
  inInfobox,
} from "../../pagina";

async function laad(params: PageProps<"/koople/[soort]/[slug]">["params"]) {
  const { soort: pad, slug: ruweSlug } = await params;
  const soort = soortVanPad(pad);
  if (!soort) notFound();
  const slug = decodeURIComponent(ruweSlug);
  const item = await haalItemOpSlug(soort, slug);
  if (!item) notFound();
  // Een oud adres (met het id) of een andere spelling: door naar het echte adres.
  if (item.slug !== slug) permanentRedirect(item.href);
  return item;
}

export async function generateMetadata({ params }: PageProps<"/koople/[soort]/[slug]">): Promise<Metadata> {
  await vereisBestuur();
  return { title: (await laad(params)).titel };
}

export default async function Wikipagina({ params }: PageProps<"/koople/[soort]/[slug]">) {
  await vereisBestuur();
  const item = await laad(params);
  const { soort } = item;
  const [samenhang, documenten, kluis] = await Promise.all([
    haalSamenhang(),
    haalDocumentlijst(),
    soort.sleutel === "account" ? haalKluistitels(item.id) : Promise.resolve([]),
  ]);
  const { index } = samenhang;
  const pagina = index.paginas.find((p) => p.href === item.href) ?? {
    doel: soort.sleutel,
    titel: item.titel,
    slug: item.slug,
    href: item.href,
  };
  const noemers = genoemdIn(pagina, samenhang.verwijzers, index);
  const document = documenten.find((rij) => rij.slug === item.documentSlug);
  const over = String(item.velden.over ?? "");
  const gevuld = soort.velden.filter((veld) => !isLeeg(item.velden[veld.sleutel]));
  const inleiding = gevuld.filter((veld) => veld.inleiding);
  const tekstvelden = gevuld.filter(
    (veld) => !veld.inleiding && !inInfobox(veld) && !["markdown", "verwijzing"].includes(veld.type) && veld.sleutel !== "tags",
  );
  const verwijzingen = soort.velden.filter((veld) => veld.type === "verwijzing" && !isLeeg(item.velden[veld.sleutel]));
  const tags = lijstVan(item.velden, "tags");

  return (
    <article>
      <Kruimelpad
        delen={[
          { label: "Koople", href: "/koople" },
          { label: soort.meervoud, href: `/koople/${soort.pad}` },
          { label: item.titel },
        ]}
      />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-[#0A2A5E] sm:text-4xl">{item.titel}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <span className="first-letter:uppercase">{soort.enkelvoud}</span>
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/koople/categorie/${encodeURIComponent(tag)}`}
                className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-foreground hover:border-[#0A2A5E]/40"
              >
                {tag}
              </Link>
            ))}
          </p>
        </div>
        <div className="niet-afdrukken flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`${item.href}/bewerken`}>
              <Pencil />
              Bewerken
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`${item.href}/geschiedenis`}>
              <History />
              Geschiedenis
            </Link>
          </Button>
          <AfdrukKnop label="Afdrukken" />
        </div>
      </div>

      <CheckWaarschuwing reden={redenOmTeChecken({ ...item, soort: soort.sleutel })} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start print:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="order-2 min-w-0 lg:order-1">
          {inleiding.map((veld) => (
            <div key={veld.sleutel} className="mb-6 text-[1.05rem] leading-relaxed">
              <p className="sr-only">{veld.label}</p>
              <Veldwaarde veld={veld} velden={item.velden} index={index} />
            </div>
          ))}
          <Sectie titel="Over">
            {over ? (
              <Documenttekst tekst={over} index={index} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Hier staat nog geen tekst.{" "}
                <Link href={`${item.href}/bewerken`} className="underline">
                  Schrijf iets
                </Link>
                .
              </p>
            )}
          </Sectie>

          {tekstvelden.map((veld) => (
            <Sectie key={veld.sleutel} titel={veld.label}>
              <Veldwaarde veld={veld} velden={item.velden} index={index} />
            </Sectie>
          ))}

          {soort.sleutel === "account" ? (
            <Sectie titel="Inloggegevens">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <LockKeyhole className="size-4 text-[#0A2A5E]" aria-hidden />
                {kluis.length > 0 ? (
                  <>
                    In de kluis:{" "}
                    {kluis.map((rij, i) => (
                      <span key={rij.id}>
                        {i > 0 ? ", " : ""}
                        <Link href={`/koople/kluis#${rij.id}`} className="text-primary underline underline-offset-2">
                          {rij.titel}
                        </Link>
                      </span>
                    ))}
                  </>
                ) : (
                  <>
                    Nog niet in de kluis.{" "}
                    <Link href={`/koople/kluis/nieuw?account=${item.id}`} className="text-primary underline underline-offset-2">
                      Zet ze in de kluis
                    </Link>
                  </>
                )}
              </p>
            </Sectie>
          ) : null}

          {verwijzingen.length > 0 ? (
            <Sectie titel="Gerelateerd">
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {verwijzingen.map((veld) => (
                  <div key={veld.sleutel}>
                    <dt className="text-sm font-medium text-muted-foreground">{veld.label}</dt>
                    <dd className="text-sm">
                      <Veldwaarde veld={veld} velden={item.velden} index={index} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Sectie>
          ) : null}

          <Sectie titel="Wordt genoemd in">
            {noemers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nog geen andere pagina linkt hierheen. Typ <code className="rounded bg-muted px-1">[[{item.titel}]]</code> in een andere pagina.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {noemers.map((noemer) => (
                  <li key={noemer.href}>
                    <Link href={noemer.href} className="text-primary underline underline-offset-2">
                      {noemer.titel}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Sectie>
        </div>

        <div className="order-1 lg:sticky lg:top-4 lg:order-2">
          <Infobox
            titel={item.titel}
            soortnaam={soort.enkelvoud}
            velden={item.velden}
            veldsoorten={soort.velden}
            index={index}
            extra={[
              ...(document
                ? [{
                    label: "Document",
                    inhoud: (
                      <Link href={documentAdres(document.slug, item.kop)} className="text-primary underline underline-offset-2">
                        {document.titel}
                        {item.kop ? ` › ${item.kop}` : ""}
                      </Link>
                    ),
                  }]
                : []),
              ...(item.bron ? [{ label: "Bron", inhoud: item.bron }] : []),
              ...(item.stand ? [{ label: "Stand", inhoud: item.stand }] : []),
            ]}
          />
        </div>
      </div>

      <footer className="mt-10 border-t border-border pt-3 text-xs text-muted-foreground">
        <Laatstgewijzigd op={item.bijgewerktOp} door={item.bijgewerktDoor} />
        {" · "}
        <Link href={`${item.href}/geschiedenis`} className="niet-afdrukken underline">
          geschiedenis
        </Link>
        <span className="hidden print:inline">Koople, de kennisbank van de SVR · {item.href}</span>
      </footer>
    </article>
  );
}
