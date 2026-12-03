import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { History, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocument, haalSamenhang } from "@/lib/kennisbank/gegevens";
import { genoemdIn } from "@/lib/kennisbank/links";
import { documentAdres, koppenVan } from "@/lib/kennisbank/tekst";
import { redenOmTeChecken } from "@/lib/kennisbank/versies";

import { AfdrukKnop } from "../../knoppen";
import { Documenttekst } from "../../markdown";
import { CheckWaarschuwing, Kruimelpad, Laatstgewijzigd } from "../../pagina";

export async function generateMetadata({ params }: PageProps<"/koople/documenten/[slug]">): Promise<Metadata> {
  await vereisBestuur();
  const document = await haalDocument((await params).slug);
  return { title: document?.titel ?? "Document" };
}

export default async function DocumentLezen({ params }: PageProps<"/koople/documenten/[slug]">) {
  await vereisBestuur();
  const [document, samenhang] = await Promise.all([haalDocument((await params).slug), haalSamenhang()]);
  if (!document) notFound();
  const koppen = koppenVan(document.inhoud);
  const adres = documentAdres(document.slug);
  const noemers = genoemdIn(
    { doel: "document", titel: document.titel, slug: document.slug, href: adres },
    samenhang.verwijzers,
    samenhang.index,
  );

  return (
    <>
      <Kruimelpad
        delen={[
          { label: "Koople", href: "/koople" },
          { label: "Documenten", href: "/koople/documenten" },
          { label: document.titel },
        ]}
      />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-[#0A2A5E]">{document.titel}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {[document.groep, document.stand ? `stand ${document.stand}` : "", document.bron].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="niet-afdrukken flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`${adres}/bewerken`}>
              <Pencil />
              Bewerken
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`${adres}/geschiedenis`}>
              <History />
              Geschiedenis
            </Link>
          </Button>
          <AfdrukKnop label="Afdrukken" />
        </div>
      </div>
      <CheckWaarschuwing reden={redenOmTeChecken(document)} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_15rem] lg:items-start lg:gap-6">
        <Card className="min-w-0 print:border-0 print:shadow-none">
          <CardContent className="pt-5 sm:px-8 print:px-0">
            <Documenttekst tekst={document.inhoud} index={samenhang.index} />
            {noemers.length > 0 ? (
              <div className="mt-8 border-t border-border pt-3 text-sm">
                <p className="mb-1 font-semibold text-[#0A2A5E]">Wordt genoemd in</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {noemers.map((noemer) => (
                    <li key={noemer.href}>
                      <Link href={noemer.href} className="text-primary underline underline-offset-2">
                        {noemer.titel}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="mt-8 border-t border-border pt-3 text-xs text-muted-foreground">
              <Laatstgewijzigd op={document.bijgewerktOp} door={document.bijgewerktDoor} />
            </p>
          </CardContent>
        </Card>
        {koppen.length > 1 ? (
          <nav aria-label="Inhoudsopgave" className="niet-afdrukken order-first lg:sticky lg:top-4 lg:order-none">
            <details className="rounded-xl border border-border bg-card px-4 py-3 text-sm lg:hidden">
              <summary className="cursor-pointer font-semibold">Op deze pagina</summary>
              <ul className="mt-2 space-y-1">
                {koppen.map((kop) => (
                  <li key={kop.id}>
                    <a href={`#${kop.id}`} className="block py-1.5 text-muted-foreground">
                      {kop.tekst}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
            <p className="mb-2 hidden text-sm font-semibold lg:block">Op deze pagina</p>
            <ul className="hidden space-y-1 text-sm lg:block">
              {koppen.map((kop) => (
                <li key={kop.id}>
                  <a href={`#${kop.id}`} className="block py-0.5 text-muted-foreground hover:text-primary hover:underline">
                    {kop.tekst}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </>
  );
}
