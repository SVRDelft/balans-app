import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { haalItemOpSlug } from "@/lib/kennisbank/gegevens";
import { leesVelden } from "@/lib/kennisbank/omzetten";
import { soortVanPad } from "@/lib/kennisbank/soorten";
import { alsRegels } from "@/lib/kennisbank/versies";

import { Geschiedenis, TerugNaar, haalVersies } from "../../../geschiedenis";
import { Kruimelpad } from "../../../pagina";

export const metadata: Metadata = { title: "Geschiedenis" };

export default async function ItemGeschiedenis({ params, searchParams }: PageProps<"/koople/[soort]/[slug]/geschiedenis">) {
  await vereisBestuur();
  const { soort: pad, slug: ruweSlug } = await params;
  const soort = soortVanPad(pad);
  if (!soort) notFound();
  const slug = decodeURIComponent(ruweSlug);
  const item = await haalItemOpSlug(soort, slug);
  if (!item) notFound();
  if (item.slug !== slug) permanentRedirect(`${item.href}/geschiedenis`);
  const { van, naar } = await searchParams;

  const bewaard = await haalVersies("item", item.id, (oud) =>
    alsRegels(soort, {
      titel: String(oud.titel ?? ""),
      velden: leesVelden(soort, String(oud.velden ?? "{}")),
      stand: String(oud.stand ?? ""),
      bron: String(oud.bron ?? ""),
    }),
  );

  return (
    <>
      <Kruimelpad
        delen={[
          { label: "Koople", href: "/koople" },
          { label: soort.meervoud, href: `/koople/${soort.pad}` },
          { label: item.titel, href: item.href },
          { label: "Geschiedenis" },
        ]}
      />
      <Paginakop titel={`Geschiedenis van ${item.titel}`} beschrijving={<TerugNaar href={item.href} titel={item.titel} />} />
      <Geschiedenis
        versies={[
          { id: "nu", op: item.bijgewerktOp, door: item.bijgewerktDoor, regels: alsRegels(soort, item) },
          ...bewaard,
        ]}
        van={typeof van === "string" ? van : undefined}
        naar={typeof naar === "string" ? naar : undefined}
      />
    </>
  );
}
