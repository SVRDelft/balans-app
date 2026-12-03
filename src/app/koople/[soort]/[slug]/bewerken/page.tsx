import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Trash2 } from "lucide-react";

import { BevestigKnop } from "@/components/bevestigknop";
import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst, haalItemOpSlug, haalTitels } from "@/lib/kennisbank/gegevens";
import { soortVanPad } from "@/lib/kennisbank/soorten";

import { verwijder } from "../../../acties";
import { ItemFormulier } from "../../formulier";

export const metadata: Metadata = { title: "Bewerken" };

export default async function ItemBewerken({ params }: PageProps<"/koople/[soort]/[slug]/bewerken">) {
  await vereisBestuur();
  const { soort: pad, slug: ruweSlug } = await params;
  const soort = soortVanPad(pad);
  if (!soort) notFound();
  const slug = decodeURIComponent(ruweSlug);
  const [item, documenten, titels] = await Promise.all([haalItemOpSlug(soort, slug), haalDocumentlijst(), haalTitels()]);
  if (!item) notFound();
  if (item.slug !== slug) permanentRedirect(`${item.href}/bewerken`);

  return (
    <>
      <Paginakop
        titel={`${item.titel} bewerken`}
        acties={
          <BevestigKnop
            actie={verwijder}
            vraag={`"${item.titel}" verwijderen? Je kunt het terugzetten via Beheer.`}
            velden={{ id: item.id, doel: "item" }}
          >
            <Trash2 />
            Verwijderen
          </BevestigKnop>
        }
      />
      <ItemFormulier
        soort={soort}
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
          href: item.href,
        }}
        documenten={documenten}
        titels={titels}
      />
    </>
  );
}
