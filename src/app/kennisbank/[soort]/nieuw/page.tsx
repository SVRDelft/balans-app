import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst } from "@/lib/kennisbank/gegevens";
import { soortVanPad } from "@/lib/kennisbank/soorten";

import { ItemFormulier } from "../formulier";

export const metadata: Metadata = { title: "Toevoegen" };

export default async function NieuwItem({ params }: PageProps<"/kennisbank/[soort]/nieuw">) {
  await vereisBestuur();
  const soort = soortVanPad((await params).soort);
  if (!soort) notFound();

  return (
    <>
      <Paginakop titel={`Toevoegen aan ${soort.meervoud.toLowerCase()}`} />
      <ItemFormulier soort={soort} documenten={await haalDocumentlijst()} />
    </>
  );
}
