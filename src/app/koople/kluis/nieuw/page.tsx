import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalAccountkeuzes, kluisOpenTot } from "@/lib/kluis/kluis";
import { maakSterkWachtwoord, sleutelstatus } from "@/lib/kluis/versleutelen";

import { Kluisformulier } from "../formulier";
import { KluisUit } from "../kluis-uit";

export const metadata: Metadata = { title: "Toevoegen aan de kluis" };

export default async function NieuwKluisitem({ searchParams }: PageProps<"/koople/kluis/nieuw">) {
  const sessie = await vereisBestuur();
  if (sleutelstatus() !== "ok") return <KluisUit />;
  if (!(await kluisOpenTot(sessie.gebruikerId))) redirect("/koople/kluis");
  const { account } = await searchParams;

  return (
    <>
      <Paginakop titel="Toevoegen aan de kluis" />
      <Kluisformulier
        accounts={await haalAccountkeuzes()}
        beginAccount={typeof account === "string" ? account : undefined}
        voorstel={maakSterkWachtwoord()}
      />
    </>
  );
}
