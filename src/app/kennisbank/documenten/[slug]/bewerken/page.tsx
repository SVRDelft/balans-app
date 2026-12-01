import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocument, haalDocumentlijst } from "@/lib/kennisbank/gegevens";

import { verwijder } from "../../../acties";
import { DocumentFormulier } from "../../formulier";

export const metadata: Metadata = { title: "Document bewerken" };

export default async function DocumentBewerken({
  params,
}: PageProps<"/kennisbank/documenten/[slug]/bewerken">) {
  await vereisBestuur();
  const [document, lijst] = await Promise.all([haalDocument((await params).slug), haalDocumentlijst()]);
  if (!document) notFound();
  const { id, slug, titel, groep, volgorde, bron, stand, inhoud, versie } = document;

  return (
    <>
      <Paginakop
        titel={`${titel} bewerken`}
        acties={
          <BevestigKnop
            actie={verwijder}
            vraag={`"${titel}" verwijderen? Je kunt het terugzetten via Beheer.`}
            velden={{ id, doel: "document" }}
          >
            <Trash2 />
            Verwijderen
          </BevestigKnop>
        }
      />
      <DocumentFormulier
        document={{ id, slug, titel, groep, volgorde, bron, stand, inhoud, versie }}
        groepen={[...new Set(lijst.map((rij) => rij.groep))]}
      />
    </>
  );
}
