"use client";

import { useActionState } from "react";

import type { ActieStaat } from "@/lib/acties";

import { vinkGewisseld } from "../acties";

export function Wisselvinkje({ id, titel, gewisseld }: { id: string; titel: string; gewisseld: boolean }) {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(vinkGewisseld, {});
  return (
    <form action={actie} className="flex flex-col">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="aan" value={gewisseld ? "nee" : "ja"} />
      <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={gewisseld}
          disabled={bezig}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="size-4"
        />
        <span className={gewisseld ? "text-muted-foreground line-through" : "font-medium"}>{titel}</span>
      </label>
      {staat.fout ? (
        <span role="alert" className="text-xs text-destructive">
          {staat.fout}
        </span>
      ) : null}
    </form>
  );
}
