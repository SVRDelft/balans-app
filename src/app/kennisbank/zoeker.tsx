"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Leeg, Melding } from "@/components/ui/melding";
import type { Treffer } from "@/lib/kennisbank/zoeken";

/** Zoekbalk die tijdens het typen zoekt. Zonder vraag staat er wat je meegeeft. */
export function Zoeker({
  beginvraag,
  begintreffers,
  children,
}: {
  beginvraag: string;
  begintreffers: Treffer[];
  children: React.ReactNode;
}) {
  const [vraag, setVraag] = useState(beginvraag);
  const [gezocht, setGezocht] = useState(beginvraag);
  const [treffers, setTreffers] = useState(begintreffers);
  const [fout, setFout] = useState(false);

  useEffect(() => {
    const schoon = vraag.trim();
    // Staat het antwoord er al, dan ook het adres met rust laten: dat zou een
    // klik op een resultaat kunnen afbreken.
    if (schoon === gezocht) return;
    const stop = new AbortController();
    const wacht = setTimeout(async () => {
      // Zo werkt de terugknop en kun je een zoekopdracht doorsturen.
      window.history.replaceState(null, "", schoon ? `?q=${encodeURIComponent(schoon)}` : window.location.pathname);
      if (schoon.length < 2) {
        setTreffers([]);
        setGezocht("");
        return;
      }
      try {
        const antwoord = await fetch(`/api/kennisbank/zoeken?q=${encodeURIComponent(schoon)}`, {
          signal: stop.signal,
        });
        if (!antwoord.ok) throw new Error();
        setTreffers((await antwoord.json()).treffers);
        setGezocht(schoon);
        setFout(false);
      } catch {
        if (!stop.signal.aborted) setFout(true);
      }
    }, 200);
    return () => {
      clearTimeout(wacht);
      stop.abort();
    };
  }, [vraag, gezocht]);

  return (
    <>
      <form role="search" action="/kennisbank" className="relative mb-6" onSubmit={(e) => e.preventDefault()}>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          name="q"
          value={vraag}
          onChange={(e) => setVraag(e.target.value)}
          maxLength={100}
          aria-label="Zoek in de kennisbank"
          placeholder="Bijvoorbeeld krans, annual report, StOF of turfjes"
          className="h-13 w-full rounded-xl border-2 border-[#0A2A5E]/25 bg-card pr-4 pl-12 text-base shadow-sm placeholder:text-muted-foreground focus-visible:border-[#0A2A5E] focus-visible:outline-none"
        />
      </form>

      {fout ? <Melding toon="fout">Zoeken lukte niet. Vernieuw de pagina; misschien ben je uitgelogd.</Melding> : null}

      <p className="sr-only" role="status">
        {gezocht ? `${treffers.length} resultaten voor ${gezocht}` : ""}
      </p>

      {!gezocht ? (
        children
      ) : treffers.length === 0 ? (
        <Leeg titel={`Niets gevonden voor "${gezocht}"`}>Probeer een ander woord of een deel ervan.</Leeg>
      ) : (
        <ol className="space-y-2">
          {treffers.map((treffer, i) => (
            <li key={`${treffer.href}-${i}`}>
              <Link
                href={treffer.href}
                className="block rounded-xl border border-border bg-card px-5 py-4 shadow-sm hover:border-[#0A2A5E]/40 hover:bg-[#EAF3FB]"
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Badge variant="neutraal">{treffer.type}</Badge>
                  <span className="font-semibold text-[#0A2A5E]">{treffer.titel}</span>
                  {treffer.kop ? <span className="text-sm text-muted-foreground">› {treffer.kop}</span> : null}
                </span>
                <span className="mt-1 block text-sm break-words">
                  {treffer.fragmenten.map((fragment, j) =>
                    fragment.raak ? (
                      <mark key={j} className="rounded-sm bg-[#F6C400]/50 text-foreground">
                        {fragment.tekst}
                      </mark>
                    ) : (
                      <span key={j}>{fragment.tekst}</span>
                    ),
                  )}
                </span>
                {treffer.herkomst ? (
                  <span className="mt-1 block text-xs text-muted-foreground">{treffer.herkomst}</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
