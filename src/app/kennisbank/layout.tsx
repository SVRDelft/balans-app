import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { LogOut } from "lucide-react";

import { vereisBestuur } from "@/lib/auth/server";
import { onbeveiligdMaarToegestaan } from "@/lib/beveiliging";

import { uitloggen } from "../inloggen/acties";
import { Kennisbankmenu } from "./menu";

// Een eigen deel van de site, los van de administratie, maar met dezelfde deur:
// alleen het bestuur. Nooit in een zoekmachine.
export const metadata: Metadata = {
  title: { default: "Kennisbank · SVR", template: "%s · Kennisbank SVR" },
  description: "Overdracht en inwerken van het SVR-bestuur.",
  robots: { index: false, follow: false },
};

export default async function KennisbankLayout({ children }: { children: React.ReactNode }) {
  const sessie = await vereisBestuur();
  const onbeveiligd = onbeveiligdMaarToegestaan(await headers());

  return (
    <div className="min-h-dvh">
      {onbeveiligd ? (
        <p className="bg-destructive px-4 py-1.5 text-center text-xs text-white">
          Onbeveiligde verbinding (http): gegevens gaan leesbaar over het netwerk.
        </p>
      ) : null}
      <a
        href="#inhoud"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-white"
      >
        Naar de inhoud
      </a>
      <header className="niet-afdrukken border-b border-border">
        <div className="border-b-4 border-[#F6C400] bg-[#0A2A5E] text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/kennisbank" className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/api/logo" alt="" className="size-10 rounded-lg bg-white object-contain" />
              <span>
                <span className="block text-[0.68rem] font-semibold tracking-[0.18em] text-[#CFE2F3] uppercase">
                  SVR Delft
                </span>
                <span className="block text-base font-semibold">Kennisbank</span>
              </span>
            </Link>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <Link href="/beheer" className="underline-offset-4 hover:underline">
                Naar de administratie
              </Link>
              <form action={uitloggen}>
                <button
                  type="submit"
                  className="flex min-h-9 items-center gap-1.5 text-[#CFE2F3] underline-offset-4 hover:underline"
                  title={`Ingelogd als ${sessie.naam}`}
                >
                  <LogOut className="size-4" aria-hidden />
                  Uitloggen
                </button>
              </form>
            </div>
          </div>
        </div>
        <Kennisbankmenu />
      </header>
      <main id="inhoud" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 outline-none lg:py-8">
        {children}
      </main>
    </div>
  );
}
