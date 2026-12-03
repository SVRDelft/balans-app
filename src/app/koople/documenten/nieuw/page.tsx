import type { Metadata } from "next";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst } from "@/lib/kennisbank/gegevens";

import { DocumentFormulier } from "../formulier";

export const metadata: Metadata = { title: "Document toevoegen" };

export default async function NieuwDocument({ searchParams }: PageProps<"/koople/documenten/nieuw">) {
  await vereisBestuur();
  const { titel } = await searchParams;
  const groepen = [...new Set((await haalDocumentlijst()).map((document) => document.groep))];
  return (
    <>
      <Paginakop titel="Document toevoegen" />
      <DocumentFormulier groepen={groepen} begintitel={typeof titel === "string" ? titel.slice(0, 180) : ""} />
    </>
  );
}
