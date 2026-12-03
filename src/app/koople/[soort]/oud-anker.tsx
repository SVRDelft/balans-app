"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Oude links uit de kennisbank wezen naar een kaartje met een anker:
 * /kennisbank/personen#<id>. Een anker komt nooit bij de server, dus dit
 * doorsturen naar de eigen pagina gebeurt in de browser.
 */
export function OudAnker({ adressen }: { adressen: Record<string, string> }) {
  const router = useRouter();
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && adressen[id]) router.replace(adressen[id]);
  }, [adressen, router]);
  return null;
}
