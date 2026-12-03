import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Circle, LockKeyhole } from "lucide-react";

import { Paginakop } from "@/components/paginakop";
import { vereisBestuur } from "@/lib/auth/server";
import { formatteerDatum } from "@/lib/datum";
import { haalSamenhang } from "@/lib/kennisbank/gegevens";
import { MAANDEN, lijstVan, soortVan, tekstVan } from "@/lib/kennisbank/soorten";
import { haalKluiswissel } from "@/lib/kluis/kluis";
import { sleutelstatus } from "@/lib/kluis/versleutelen";

import { AfdrukKnop } from "../knoppen";
import { Sectie, Veldwaarde } from "../pagina";

export const metadata: Metadata = { title: "Wissel" };

/**
 * Alles wat bij de bestuurswissel hoort op één pagina, om samen door te lopen
 * of af te drukken: de jaarmomenten van augustus en september, wat er per
 * account moet gebeuren, en welke wachtwoorden al veranderd zijn.
 */
export default async function Wissel() {
  await vereisBestuur();
  const [{ items, index }, kluis] = await Promise.all([
    haalSamenhang(),
    sleutelstatus() === "ok" ? haalKluiswissel() : Promise.resolve(null),
  ]);
  const kalender = soortVan("kalender")!;
  const account = soortVan("account")!;
  const stappenveld = kalender.velden.find((veld) => veld.sleutel === "stappen")!;
  const wisselveld = account.velden.find((veld) => veld.sleutel === "bijWissel")!;

  const momenten = items.filter(
    (item) => item.soort.sleutel === "kalender" && lijstVan(item.velden, "maanden").some((m) => m === "8" || m === "9"),
  );
  const accounts = items.filter((item) => item.soort.sleutel === "account" && lijstVan(item.velden, "bijWissel").length > 0);
  const getagd = items.filter(
    (item) =>
      !momenten.includes(item) &&
      !accounts.includes(item) &&
      lijstVan(item.velden, "tags").some((tag) => tag.toLocaleLowerCase("nl") === "wissel"),
  );

  return (
    <>
      <Paginakop
        titel="Wissel"
        beschrijving="Alles voor de bestuurswissel op één pagina: de jaarkalender van augustus en september, wat er per account moet gebeuren en de wachtwoorden in de kluis."
        acties={<AfdrukKnop />}
      />
      <div className="max-w-4xl space-y-2">
        <Sectie titel="Jaarkalender: augustus en september">
          {momenten.length === 0 ? (
            <p className="text-sm text-muted-foreground">Geen jaarmomenten in augustus of september.</p>
          ) : (
            <ul className="space-y-4">
              {momenten.map((item) => (
                <li key={item.id} className="rounded-lg border border-border bg-card p-4 print:break-inside-avoid">
                  <p className="font-semibold">
                    <Link href={item.href} className="text-[#1A4C8B] hover:underline">
                      {item.titel}
                    </Link>
                  </p>
                  <p className="text-sm text-muted-foreground first-letter:uppercase">
                    {[
                      lijstVan(item.velden, "maanden").map((m) => MAANDEN[Number(m) - 1]).join(", "),
                      tekstVan(item.velden, "wanneer"),
                      lijstVan(item.velden, "wie").join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {lijstVan(item.velden, "stappen").length > 0 ? (
                    <div className="mt-2 text-sm">
                      <Veldwaarde veld={stappenveld} velden={item.velden} index={index} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Sectie>

        <Sectie titel="Accounts: wat er bij de wissel moet gebeuren">
          {accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bij geen enkel account staat iets onder Bij de wissel.</p>
          ) : (
            <ul className="space-y-4">
              {accounts.map((item) => (
                <li key={item.id} className="rounded-lg border border-border bg-card p-4 print:break-inside-avoid">
                  <p className="mb-2 font-semibold">
                    <Link href={item.href} className="text-[#1A4C8B] hover:underline">
                      {item.titel}
                    </Link>
                  </p>
                  <div className="text-sm">
                    <Veldwaarde veld={wisselveld} velden={item.velden} index={index} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Sectie>

        <Sectie titel="Wachtwoorden in de kluis">
          {kluis === null ? (
            <p className="text-sm text-muted-foreground">De kluis staat uit (KLUIS_SLEUTEL ontbreekt).</p>
          ) : kluis.rijen.length === 0 ? (
            <p className="text-sm text-muted-foreground">De kluis is nog leeg.</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                {kluis.rijen.filter((rij) => rij.gewisseld).length} van {kluis.rijen.length} veranderd sinds{" "}
                {formatteerDatum(kluis.vanaf)}. Afvinken doe je in de kluis.
              </p>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {kluis.rijen.map((rij) => (
                  <li key={rij.id} className="flex items-center gap-2">
                    {rij.gewisseld ? (
                      <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="veranderd" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="nog niet veranderd" />
                    )}
                    {rij.titel}
                  </li>
                ))}
              </ul>
              <Link href="/koople/kluis/wissel" className="niet-afdrukken mt-3 inline-flex items-center gap-1.5 text-sm text-primary underline underline-offset-2">
                <LockKeyhole className="size-4" aria-hidden />
                Naar de wissel in de kluis
              </Link>
            </>
          )}
        </Sectie>

        {getagd.length > 0 ? (
          <Sectie titel="Ook met de categorie wissel">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {getagd.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="text-primary underline underline-offset-2">
                    {item.titel}
                  </Link>{" "}
                  <span className="text-muted-foreground">({item.soort.enkelvoud})</span>
                </li>
              ))}
            </ul>
          </Sectie>
        ) : null}
      </div>
    </>
  );
}
