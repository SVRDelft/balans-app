"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Search, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Leeg, Melding } from "@/components/ui/melding";
import type { Treffer } from "@/lib/kennisbank/zoeken";
import { cn } from "@/lib/utils";

import { KoopleLogo } from "./logo";

/** "/koople/personen/jan#kop" → "koople › personen › jan": het adres, zoals een zoekmachine dat toont. */
const adresVan = (href: string) => href.split(/[?#]/)[0].split("/").filter(Boolean).join(" › ");

/**
 * De startpagina van Koople: één grote zoekbalk die tijdens het typen zoekt.
 * Zonder vraag staat eronder wat je meegeeft (deze maand, recent, categorieën).
 */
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
  const veld = useRef<HTMLInputElement>(null);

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
        const antwoord = await fetch(`/api/koople/zoeken?q=${encodeURIComponent(schoon)}`, {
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

  const start = !gezocht && vraag.trim().length < 2;

  return (
    <>
      <div className={cn("flex flex-col", start ? "items-center pt-4 pb-8 sm:pt-12" : "pb-4")}>
        {start ? <KoopleLogo groot className="mb-7" /> : null}
        <form
          role="search"
          action="/koople"
          className={cn("w-full", start ? "max-w-2xl" : "max-w-3xl")}
          onSubmit={(e) => {
            e.preventDefault();
            veld.current?.blur();
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              ref={veld}
              id="koople-zoek"
              type="search"
              name="q"
              value={vraag}
              onChange={(e) => setVraag(e.target.value)}
              maxLength={100}
              autoFocus={start}
              aria-label="Zoek in Koople"
              aria-keyshortcuts="/"
              placeholder="Zoek een persoon, overleg, deadline of traditie"
              className="h-13 w-full rounded-full border-2 border-[#0A2A5E]/25 bg-card pr-5 pl-12 text-base shadow-sm placeholder:text-muted-foreground hover:shadow-md focus-visible:border-[#0A2A5E] focus-visible:shadow-md focus-visible:outline-none"
            />
          </div>
          {start ? (
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button type="submit" variant="outline">
                <Search />
                Zoeken
              </Button>
              <Button variant="outline" asChild>
                <Link href="/koople/willekeurig" prefetch={false}>
                  <Sparkles />
                  Ik voel me koepelig
                </Link>
              </Button>
            </div>
          ) : null}
        </form>
      </div>

      {fout ? <Melding toon="fout">Zoeken lukte niet. Vernieuw de pagina; misschien ben je uitgelogd.</Melding> : null}

      <p className="sr-only" role="status">
        {gezocht ? `${treffers.length} resultaten voor ${gezocht}` : ""}
      </p>

      {start ? (
        children
      ) : !gezocht ? null : treffers.length === 0 ? (
        <Leeg titel={`Niets gevonden voor "${gezocht}"`}>Probeer een ander woord of een deel ervan.</Leeg>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {treffers.length === 40 ? "De eerste 40 resultaten" : `${treffers.length} ${treffers.length === 1 ? "resultaat" : "resultaten"}`}
          </p>
          <ol className="max-w-3xl space-y-6">
            {treffers.map((treffer, i) => (
              <li key={`${treffer.href}-${i}`}>
                <Link href={treffer.href} className="group block">
                  <span className="block truncate text-xs text-muted-foreground">{adresVan(treffer.href)}</span>
                  <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-lg font-semibold text-[#1A4C8B] group-hover:underline">{treffer.titel}</span>
                    {treffer.kop ? <span className="text-sm text-muted-foreground">› {treffer.kop}</span> : null}
                    <Badge variant="neutraal">{treffer.type}</Badge>
                  </span>
                  <span className="mt-1 block text-sm break-words text-foreground/85">
                    {treffer.fragmenten.map((fragment, j) =>
                      fragment.raak ? (
                        <mark key={j} className="rounded-sm bg-[#F6C400]/50 font-medium text-foreground">
                          {fragment.tekst}
                        </mark>
                      ) : (
                        <span key={j}>{fragment.tekst}</span>
                      ),
                    )}
                  </span>
                  {treffer.herkomst ? (
                    <span className="mt-0.5 block text-xs text-muted-foreground">{treffer.herkomst}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
