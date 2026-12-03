import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalDocumentlijst, haalTitels } from "@/lib/kennisbank/gegevens";
import { soortVanPad } from "@/lib/kennisbank/soorten";

import { ItemFormulier } from "../formulier";

export const metadata: Metadata = { title: "Pagina aanmaken" };

export default async function NieuwItem({ params, searchParams }: PageProps<"/koople/[soort]/nieuw">) {
  await vereisBestuur();
  const soort = soortVanPad((await params).soort);
  if (!soort) notFound();
  const { titel } = await searchParams;
  const [documenten, titels] = await Promise.all([haalDocumentlijst(), haalTitels()]);

  return (
    <>
      <Paginakop titel={`Nieuwe pagina bij ${soort.meervoud.toLowerCase()}`} />
      <ItemFormulier
        soort={soort}
        begintitel={typeof titel === "string" ? titel.slice(0, 180) : ""}
        documenten={documenten}
        titels={titels}
      />
    </>
  );
}
