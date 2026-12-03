"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Zet een tekst op het klembord. Lukt dat niet (oude browser), dan selecteren. */
export async function naarKlembord(tekst: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(tekst);
    return true;
  } catch {
    return false;
  }
}

export function KopieerKnop({ tekst, label }: { tekst: string; label: string }) {
  const [gelukt, setGelukt] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await naarKlembord(tekst)) {
          setGelukt(true);
          setTimeout(() => setGelukt(false), 1500);
        }
      }}
      className="niet-afdrukken inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
      aria-label={`${label} kopiëren`}
      title="Kopieer"
    >
      {gelukt ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      <span>{gelukt ? "Gekopieerd" : "Kopieer"}</span>
      <span className="sr-only" role="status">
        {gelukt ? "Gekopieerd" : ""}
      </span>
    </button>
  );
}

/** Afdrukken, of in het afdrukvenster "Opslaan als PDF" kiezen. */
export function AfdrukKnop({ label = "Afdrukken of PDF" }: { label?: string }) {
  return (
    <Button type="button" variant="outline" onClick={() => window.print()}>
      <Printer />
      {label}
    </Button>
  );
}
