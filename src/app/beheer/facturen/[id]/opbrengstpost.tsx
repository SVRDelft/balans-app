"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";

import { hangAanOpbrengstpost } from "../acties";

/**
 * Een factuur waarvan regels op een kostenpost staan: dat verlaagt de kosten,
 * en kan een post negatief maken. Hier kies je of hij op een opbrengstpost hoort.
 */
export function Opbrengstpost({
  factuurId,
  kostenposten,
  opbrengstposten,
}: {
  factuurId: string;
  kostenposten: string[];
  opbrengstposten: { id: string; naam: string }[];
}) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(hangAanOpbrengstpost, {});

  return (
    <Melding toon="waarschuwing" className="mb-4" titel="Geboekt op een kostenpost">
      <p>
        Deze factuur staat op kostenpost {kostenposten.join(", ")}, en die staat
        daardoor onder nul. Op een kostenpost telt een factuur als doorbelasting:
        hij verlaagt de kosten in plaats van als opbrengst te tellen. Hoort hij bij
        een opbrengstpost?
      </p>
      <form action={actie} className="mt-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={factuurId} />
        <Select name="postId" required defaultValue="" className="h-9 w-64" aria-label="Opbrengstpost">
          <option value="" disabled>
            Kies een opbrengstpost…
          </option>
          {opbrengstposten.map((post) => (
            <option key={post.id} value={post.id}>
              {post.naam}
            </option>
          ))}
        </Select>
        <Button type="submit" size="sm" disabled={bezig}>
          {bezig ? "Bezig…" : "Aan opbrengstpost hangen"}
        </Button>
      </form>
      {staat.fout ? <p className="mt-2 text-sm text-destructive">{staat.fout}</p> : null}
      {staat.melding ? <p className="mt-2 text-sm text-success">{staat.melding}</p> : null}
    </Melding>
  );
}
