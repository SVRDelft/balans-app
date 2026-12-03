"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  CalendarRange,
  FileText,
  History,
  IdCard,
  KeyRound,
  LockKeyhole,
  MessagesSquare,
  PartyPopper,
  RefreshCcw,
  Search,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/koople/personen", label: "Personen", icoon: Users },
  { href: "/koople/portefeuilles", label: "Portefeuilles", icoon: IdCard },
  { href: "/koople/jaarkalender", label: "Jaarkalender", icoon: CalendarRange },
  { href: "/koople/overleggen", label: "Overleggen", icoon: MessagesSquare },
  { href: "/koople/tradities", label: "Tradities", icoon: PartyPopper },
  { href: "/koople/accounts", label: "Accounts", icoon: KeyRound },
  { href: "/koople/documenten", label: "Documenten", icoon: FileText },
  { href: "/koople/wissel", label: "Wissel", icoon: RefreshCcw },
  { href: "/koople/kluis", label: "Kluis", icoon: LockKeyhole },
  { href: "/koople/beheer", label: "Beheer", icoon: History },
];

/** Is dit een plek waar je typt? Dan doet "/" gewoon een schuine streep. */
const typtIemand = (doel: EventTarget | null) =>
  doel instanceof HTMLElement &&
  (doel.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(doel.tagName));

/** De zoekbalk in de kop; op de startpagina staat de grote. */
export function Kopzoeker() {
  const pad = usePathname();
  const router = useRouter();
  const zoekbalk = useRef<HTMLInputElement>(null);
  if (pad === "/koople") return null;
  return (
    <form
      role="search"
      action="/koople"
      className="relative order-last w-full md:order-none md:w-72"
      onSubmit={(e) => {
        e.preventDefault();
        const vraag = zoekbalk.current?.value.trim() ?? "";
        router.push(vraag ? `/koople?q=${encodeURIComponent(vraag)}` : "/koople");
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        ref={zoekbalk}
        id="koople-zoek"
        type="search"
        name="q"
        maxLength={100}
        aria-label="Zoek in Koople"
        aria-keyshortcuts="/"
        placeholder="Zoek in Koople  /"
        className="h-10 w-full rounded-full border-0 bg-white pr-4 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-[#F6C400] focus-visible:outline-none"
      />
    </form>
  );
}

export function Kooplemenu() {
  const pad = usePathname();

  // "/" zet de cursor in de zoekbalk, zoals bij veel zoekmachines.
  useEffect(() => {
    const bijToets = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || typtIemand(e.target)) return;
      const veld = document.getElementById("koople-zoek") as HTMLInputElement | null;
      if (!veld) return;
      e.preventDefault();
      veld.focus();
      veld.select();
    };
    window.addEventListener("keydown", bijToets);
    return () => window.removeEventListener("keydown", bijToets);
  }, []);

  return (
    <nav aria-label="Koople" className="bg-white">
      <div className="mx-auto max-w-6xl px-2 sm:px-4">
        {/* Op een telefoon één rij om opzij te schuiven, anders twee rijen menu. */}
        <ul className="-mb-px flex gap-x-1 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
          {ITEMS.map(({ href, label, icoon: Icoon }) => {
            const actief = pad === href || pad.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={actief ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-1.5 border-b-3 px-2 py-2 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    actief
                      ? "border-[#F6C400] font-semibold text-[#0A2A5E]"
                      : "border-transparent text-foreground/75 hover:border-[#CFE2F3] hover:text-foreground",
                  )}
                >
                  <Icoon className="size-4 shrink-0" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
