import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";

import { Paginakop } from "@/components/paginakop";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { vereisBestuur } from "@/lib/auth/server";
import { formatteerTijdstempel } from "@/lib/datum";
import { haalDocument } from "@/lib/kennisbank/gegevens";
import { koppenVan } from "@/lib/kennisbank/tekst";

import { Documenttekst } from "../../markdown";

export async function generateMetadata({
  params,
}: PageProps<"/kennisbank/documenten/[slug]">): Promise<Metadata> {
  await vereisBestuur();
  const document = await haalDocument((await params).slug);
  return { title: document?.titel ?? "Document" };
}

export default async function DocumentLezen({ params }: PageProps<"/kennisbank/documenten/[slug]">) {
  await vereisBestuur();
  const document = await haalDocument((await params).slug);
  if (!document) notFound();
  const koppen = koppenVan(document.inhoud);

  return (
    <>
      <Paginakop
        titel={document.titel}
        beschrijving={[document.groep, document.stand ? `stand ${document.stand}` : "", document.bron]
          .filter(Boolean)
          .join(" · ")}
        acties={
          <Button variant="outline" asChild>
            <Link href={`/kennisbank/documenten/${document.slug}/bewerken`}>
              <Pencil />
              Bewerken
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_15rem] lg:items-start lg:gap-6">
        <Card className="min-w-0">
          <CardContent className="pt-5 sm:px-8">
            <Documenttekst tekst={document.inhoud} />
            <p className="mt-8 border-t border-border pt-3 text-xs text-muted-foreground">
              Laatst bijgewerkt op {formatteerTijdstempel(document.bijgewerktOp)}
              {document.bijgewerktDoor ? ` door ${document.bijgewerktDoor}` : ""}
            </p>
          </CardContent>
        </Card>
        {koppen.length > 1 ? (
          <nav aria-label="Inhoudsopgave" className="order-first lg:sticky lg:top-4 lg:order-none">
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
