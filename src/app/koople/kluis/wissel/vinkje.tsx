"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";

import type { ActieStaat } from "@/lib/acties";
import { cn } from "@/lib/utils";

import { vinkGewisseld } from "../acties";

/**
 * Een vinkje dat meteen opslaat. Het is een knop die zijn eigen waarde
 * meestuurt: een verborgen veld zou React na de eerste keer terugzetten.
 */
export function Wisselvinkje({ id, titel, gewisseld }: { id: string; titel: string; gewisseld: boolean }) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(vinkGewisseld, {});
  return (
    <form action={actie} className="flex flex-col">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        name="aan"
        value={gewisseld ? "nee" : "ja"}
        role="checkbox"
        aria-checked={gewisseld}
        disabled={bezig}
        className="flex min-h-9 items-center gap-2.5 text-left text-sm disabled:opacity-60"
      >
        <span
          aria-hidden
          className={cn(
            "flex size-4 shrink-0 items-center justify-center rounded border-2",
            gewisseld ? "border-success bg-success text-white" : "border-[#0A2A5E]/50",
          )}
        >
          {gewisseld ? <Check className="size-3" strokeWidth={3} /> : null}
        </span>
        <span className={gewisseld ? "text-muted-foreground line-through" : "font-medium"}>{titel}</span>
      </button>
      {staat.fout ? (
        <span role="alert" className="text-xs text-destructive">
          {staat.fout}
        </span>
      ) : null}
    </form>
  );
}
