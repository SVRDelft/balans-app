import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocument } from "@/lib/kennisbank/gegevens";
import { documentAdres } from "@/lib/kennisbank/tekst";

import { Geschiedenis, TerugNaar, haalVersies } from "../../../geschiedenis";
import { Kruimelpad } from "../../../pagina";

export const metadata: Metadata = { title: "Geschiedenis" };

const alsRegels = (document: Record<string, unknown>) => [
  `Titel: ${String(document.titel ?? "")}`,
  `Kopje: ${String(document.groep ?? "")}`,
  `Stand: ${String(document.stand ?? "")}`,
  `Bron: ${String(document.bron ?? "")}`,
  "",
  ...String(document.inhoud ?? "").split("\n"),
];

export default async function DocumentGeschiedenis({ params, searchParams }: PageProps<"/koople/documenten/[slug]/geschiedenis">) {
  await vereisBestuur();
  const document = await haalDocument((await params).slug);
  if (!document) notFound();
  const { van, naar } = await searchParams;
  const adres = documentAdres(document.slug);
  const bewaard = await haalVersies("document", document.id, alsRegels);

  return (
    <>
      <Kruimelpad
        delen={[
          { label: "Koople", href: "/koople" },
          { label: "Documenten", href: "/koople/documenten" },
          { label: document.titel, href: adres },
          { label: "Geschiedenis" },
        ]}
      />
      <Paginakop titel={`Geschiedenis van ${document.titel}`} beschrijving={<TerugNaar href={adres} titel={document.titel} />} />
      <Geschiedenis
        versies={[
          { id: "nu", op: document.bijgewerktOp, door: document.bijgewerktDoor, regels: alsRegels(document) },
          ...bewaard,
        ]}
        van={typeof van === "string" ? van : undefined}
        naar={typeof naar === "string" ? naar : undefined}
      />
    </>
  );
}
