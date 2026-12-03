"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";

import { importeer } from "../acties";

export function Importformulier() {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(importeer, {});
  return (
    <form action={actie} className="space-y-4">
      <Veld label="Bestand" htmlFor="bestand" verplicht>
        <Input id="bestand" name="bestand" type="file" accept=".json,application/json" required />
      </Veld>
      {staat.fout ? <Melding toon="fout">{staat.fout}</Melding> : null}
      {staat.melding ? <Melding toon="goed">{staat.melding}</Melding> : null}
      <Button type="submit" disabled={bezig}>
        <Upload />
        {bezig ? "Bezig…" : "Inlezen"}
      </Button>
    </form>
  );
}
