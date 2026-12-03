"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";

import { bewaarKluisitem } from "./acties";
import { Wachtwoordveld } from "./onderdelen";

export interface BestaandKluisitem {
  id: string;
  titel: string;
  url: string;
  gebruikersnaam: string;
  accountId: string | null;
  heeftNotitie: boolean;
  versie: number;
}

export function Kluisformulier({
  item,
  accounts,
  beginAccount,
  voorstel,
}: {
  item?: BestaandKluisitem;
  accounts: { id: string; titel: string }[];
  beginAccount?: string;
  voorstel: string;
}) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(bewaarKluisitem, {});
  const beginTitel = item?.titel ?? accounts.find((a) => a.id === beginAccount)?.titel ?? "";
  return (
    <form action={actie} className="max-w-2xl space-y-5" autoComplete="off">
      {item ? (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="versie" value={item.versie} />
        </>
      ) : null}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Veld label="Titel" htmlFor="titel" verplicht toelichting="Bijvoorbeeld Instagram of Plesk.">
            <Input id="titel" name="titel" defaultValue={beginTitel} required maxLength={180} />
          </Veld>
          <Veld label="Accountpagina in Koople" htmlFor="accountId">
            <Select id="accountId" name="accountId" defaultValue={item?.accountId ?? beginAccount ?? ""}>
              <option value="">Geen</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.titel}
                </option>
              ))}
            </Select>
          </Veld>
          <Veld label="Website" htmlFor="url" className="sm:col-span-2">
            <Input id="url" name="url" defaultValue={item?.url ?? ""} inputMode="url" maxLength={180} placeholder="https://" />
          </Veld>
          <Veld label="Gebruikersnaam" htmlFor="gebruikersnaam">
            <Input id="gebruikersnaam" name="gebruikersnaam" defaultValue={item?.gebruikersnaam ?? ""} autoComplete="off" maxLength={500} />
          </Veld>
          <Wachtwoordveld voorstel={voorstel} bestaand={Boolean(item)} />
          <Veld
            label="Notitie"
            htmlFor="notitie"
            className="sm:col-span-2"
            toelichting={
              item?.heeftNotitie
                ? "Er staat al een notitie. Leeg laten: die blijft zoals hij is. Wat je hier typt, vervangt hem."
                : "Bijvoorbeeld welk telefoonnummer de tweestapsverificatie krijgt. Geen pincodes, IBAN's of BSN's."
            }
          >
            <Textarea id="notitie" name="notitie" rows={3} maxLength={4000} />
          </Veld>
          {item?.heeftNotitie ? (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="wisNotitie" />
              Notitie wissen
            </label>
          ) : null}
        </CardContent>
      </Card>
      {staat.fout ? <Melding toon="fout">{staat.fout}</Melding> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={bezig}>
          <Save />
          {bezig ? "Bezig…" : "Opslaan"}
        </Button>
        <Button variant="ghost" asChild>
          <Link href="/koople/kluis">Annuleren</Link>
        </Button>
      </div>
    </form>
  );
}
