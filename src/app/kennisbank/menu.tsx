"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarRange,
  FileText,
  History,
  IdCard,
  KeyRound,
  MessagesSquare,
  PartyPopper,
  Search,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/kennisbank", label: "Zoeken", icoon: Search },
  { href: "/kennisbank/personen", label: "Personen", icoon: Users },
  { href: "/kennisbank/portefeuilles", label: "Portefeuilles", icoon: IdCard },
  { href: "/kennisbank/jaarkalender", label: "Jaarkalender", icoon: CalendarRange },
  { href: "/kennisbank/overleggen", label: "Overleggen", icoon: MessagesSquare },
  { href: "/kennisbank/tradities", label: "Tradities", icoon: PartyPopper },
  { href: "/kennisbank/accounts", label: "Accounts", icoon: KeyRound },
  { href: "/kennisbank/documenten", label: "Documenten", icoon: FileText },
  { href: "/kennisbank/geschiedenis", label: "Beheer", icoon: History },
];

export function Kennisbankmenu() {
  const pad = usePathname();
  return (
    <nav aria-label="Kennisbank" className="bg-white">
      <ul className="mx-auto flex max-w-6xl flex-wrap gap-x-1 gap-y-0.5 px-2 sm:px-4">
        {ITEMS.map(({ href, label, icoon: Icoon }) => {
          const actief = href === "/kennisbank" ? pad === href : pad.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actief ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-1.5 border-b-3 px-2.5 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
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
    </nav>
  );
}
