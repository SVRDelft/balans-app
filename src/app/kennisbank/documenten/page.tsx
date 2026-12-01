import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Paginakop } from "@/components/paginakop";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst } from "@/lib/kennisbank/gegevens";

export const metadata: Metadata = { title: "Documenten" };

export default async function Documenten() {
  await vereisBestuur();
  const documenten = await haalDocumentlijst();
  const groepen = [...new Set(documenten.map((document) => document.groep))];

  return (
    <>
      <Paginakop
        titel="Documenten"
        beschrijving="De overdracht en stukken van eerdere besturen. Open een document om het te lezen of te bewerken."
        acties={
          <Button asChild>
            <Link href="/kennisbank/documenten/nieuw">
              <Plus />
              Document toevoegen
            </Link>
          </Button>
        }
      />
      {documenten.length === 0 ? <Leeg titel="Nog geen documenten" /> : null}
      <div className="space-y-5">
        {groepen.map((groep) => (
          <Card key={groep}>
            <CardHeader>
              <CardTitle>{groep}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {documenten
                  .filter((document) => document.groep === groep)
                  .map((document) => (
                    <li key={document.slug}>
                      <Link
                        href={`/kennisbank/documenten/${document.slug}`}
                        className="flex min-h-10 flex-wrap items-baseline justify-between gap-x-4 py-2 hover:text-primary hover:underline"
                      >
                        <span>{document.titel}</span>
                        {document.stand ? (
                          <span className="text-xs text-muted-foreground">Stand {document.stand}</span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
