import type { Metadata } from "next";
import Link from "next/link";

import { Paginakop } from "@/components/paginakop";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { haalItems } from "@/lib/kennisbank/gegevens";
import { SOORTEN, lijstVan } from "@/lib/kennisbank/soorten";

import { Kruimelpad } from "../../pagina";

export async function generateMetadata({ params }: PageProps<"/koople/categorie/[tag]">): Promise<Metadata> {
  return { title: `Categorie ${decodeURIComponent((await params).tag)}` };
}

/** Alle pagina's met dezelfde categorie, over de soorten heen. */
export default async function Categorie({ params }: PageProps<"/koople/categorie/[tag]">) {
  await vereisBestuur();
  const tag = decodeURIComponent((await params).tag);
  const sleutel = tag.toLocaleLowerCase("nl");
  const items = (await haalItems()).filter((item) =>
    lijstVan(item.velden, "tags").some((t) => t.toLocaleLowerCase("nl") === sleutel),
  );

  return (
    <>
      <Kruimelpad delen={[{ label: "Koople", href: "/koople" }, { label: `Categorie ${tag}` }]} />
      <Paginakop titel={`Categorie: ${tag}`} beschrijving={`${items.length} ${items.length === 1 ? "pagina" : "pagina's"}`} />
      {items.length === 0 ? (
        <Leeg titel="Geen pagina's met deze categorie" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOORTEN.map((soort) => {
            const lijst = items.filter((item) => item.soort.sleutel === soort.sleutel);
            if (lijst.length === 0) return null;
            return (
              <section key={soort.sleutel} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <h2 className="mb-2 border-b-2 border-[#F6C400] pb-1 font-semibold text-[#0A2A5E]">{soort.meervoud}</h2>
                <ul className="space-y-1 text-sm">
                  {lijst.map((item) => (
                    <li key={item.id}>
                      <Link href={item.href} className="text-[#1A4C8B] hover:underline">
                        {item.titel}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
