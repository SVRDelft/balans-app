import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst, haalItem } from "@/lib/kennisbank/gegevens";

import { verwijder } from "../../acties";
import { ItemFormulier } from "../formulier";

export const metadata: Metadata = { title: "Bewerken" };

export default async function ItemBewerken({ params }: PageProps<"/kennisbank/[soort]/[id]">) {
  await vereisBestuur();
  const { soort: pad, id } = await params;
  const [item, documenten] = await Promise.all([haalItem(id), haalDocumentlijst()]);
  if (!item || item.soort.pad !== pad) notFound();

  return (
    <>
      <Paginakop
        titel={`${item.titel} bewerken`}
        acties={
          <BevestigKnop
            actie={verwijder}
            vraag={`"${item.titel}" verwijderen? Je kunt het terugzetten via Beheer.`}
            velden={{ id, doel: "item" }}
          >
            <Trash2 />
            Verwijderen
          </BevestigKnop>
        }
      />
      <ItemFormulier
        soort={item.soort}
        item={{
          id: item.id,
          titel: item.titel,
          volgorde: item.volgorde,
          velden: item.velden,
          documentSlug: item.documentSlug,
          kop: item.kop,
          bron: item.bron,
          stand: item.stand,
          versie: item.versie,
        }}
        documenten={documenten}
      />
    </>
  );
}
