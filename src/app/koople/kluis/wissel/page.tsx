import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Paginakop } from "@/components/paginakop";
import { Card, CardContent } from "@/components/ui/card";
import { Leeg } from "@/components/ui/melding";
import { vereisBestuur } from "@/lib/auth/server";
import { formatteerDatum } from "@/lib/datum";
import { haalKluiswissel, kluisOpenTot } from "@/lib/kluis/kluis";
import { sleutelstatus } from "@/lib/kluis/versleutelen";

import { KluisUit } from "../kluis-uit";
import { Wisselvinkje } from "./vinkje";

export const metadata: Metadata = { title: "Kluis: wissel" };

/** Na de bestuurswissel: per item afvinken dat het wachtwoord is veranderd. */
export default async function Kluiswissel() {
  const sessie = await vereisBestuur();
  if (sleutelstatus() !== "ok") return <KluisUit />;
  if (!(await kluisOpenTot(sessie.gebruikerId))) redirect("/koople/kluis");
  const { vanaf, rijen } = await haalKluiswissel();
  const klaar = rijen.filter((rij) => rij.gewisseld).length;

  return (
    <>
      <Paginakop
        titel="Wachtwoorden wisselen"
        beschrijving={`Na de bestuurswissel verander je elk wachtwoord, zodat het oude bestuur er niet meer bij kan. Telt vanaf ${formatteerDatum(vanaf)}. Een nieuw wachtwoord opslaan vinkt het vanzelf af.`}
      />
      {rijen.length === 0 ? (
        <Leeg titel="De kluis is nog leeg" />
      ) : (
        <Card className="max-w-2xl">
          <CardContent className="pt-5">
            <p className="mb-3 text-sm font-medium" role="status">
              {klaar} van {rijen.length} veranderd
            </p>
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-success" style={{ width: `${Math.round((klaar / rijen.length) * 100)}%` }} />
            </div>
            <ul className="divide-y divide-border">
              {rijen.map((rij) => (
                <li key={rij.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <Wisselvinkje id={rij.id} titel={rij.titel} gewisseld={rij.gewisseld} />
                  <span className="text-xs text-muted-foreground">
                    {rij.gewisseld && rij.gewisseldOp
                      ? `${formatteerDatum(rij.gewisseldOp)}${rij.gewisseldDoor ? `, ${rij.gewisseldDoor}` : ""}`
                      : ""}{" "}
                    <Link href={`/koople/kluis/${rij.id}`} className="underline">
                      nieuw wachtwoord invullen
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}
