"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, LockKeyhole, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Veld } from "@/components/ui/input";
import { Melding } from "@/components/ui/melding";
import type { ActieStaat } from "@/lib/acties";

import { haalGeheim, openKluis } from "./acties";

const ZICHTBAAR_MS = 30_000;

export function Openformulier() {
  const [staat, actie, bezig] = useActionState<ActieStaat, FormData>(openKluis, {});
  return (
    <form action={actie} className="max-w-sm space-y-4">
      <Veld label="Je eigen wachtwoord" htmlFor="kluis-wachtwoord" toelichting="Hetzelfde als waarmee je inlogt. De kluis blijft daarna tien minuten open.">
        <Input id="kluis-wachtwoord" name="wachtwoord" type="password" autoComplete="current-password" required autoFocus />
      </Veld>
      {staat.fout ? <Melding toon="fout">{staat.fout}</Melding> : null}
      <Button type="submit" disabled={bezig}>
        <LockKeyhole />
        {bezig ? "Bezig…" : "Kluis openen"}
      </Button>
    </form>
  );
}

/**
 * Een verborgen waarde met Tonen en Kopieer. Elke klik haalt de waarde
 * opnieuw op bij de server, die het in het auditlog zet; na 30 seconden is
 * hij weer weg, ook van het klembord als dat kan.
 */
export function Geheimveld({ id, veld, label }: { id: string; veld: "wachtwoord" | "notitie"; label: string }) {
  const [waarde, setWaarde] = useState<string | null>(null);
  const [gekopieerd, setGekopieerd] = useState(false);
  const [fout, setFout] = useState("");
  const [bezig, setBezig] = useState(false);
  const verbergen = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(verbergen.current), []);

  const haal = async (doel: "tonen" | "kopieren") => {
    setBezig(true);
    setFout("");
    const antwoord = await haalGeheim(id, veld, doel).catch(() => ({ fout: "Dat lukte niet. Vernieuw de pagina.", waarde: undefined }));
    setBezig(false);
    if (antwoord.fout || antwoord.waarde === undefined) {
      setFout(antwoord.fout ?? "Dat lukte niet.");
      return null;
    }
    return antwoord.waarde;
  };

  const tonen = async () => {
    if (waarde !== null) {
      setWaarde(null);
      return;
    }
    const gekregen = await haal("tonen");
    if (gekregen === null) return;
    setWaarde(gekregen);
    clearTimeout(verbergen.current);
    verbergen.current = setTimeout(() => setWaarde(null), ZICHTBAAR_MS);
  };

  const kopieer = async () => {
    const gekregen = await haal("kopieren");
    if (gekregen === null) return;
    try {
      await navigator.clipboard.writeText(gekregen);
      setGekopieerd(true);
      setTimeout(() => setGekopieerd(false), 2000);
      // Na 30 seconden het klembord weer leegmaken, als er nog hetzelfde op staat.
      setTimeout(async () => {
        try {
          if ((await navigator.clipboard.readText()) === gekregen) await navigator.clipboard.writeText("");
        } catch {
          // Lezen mag niet altijd; dan laten we het zo.
        }
      }, ZICHTBAAR_MS);
    } catch {
      // Kopiëren mocht niet (oude browser): dan maar laten zien.
      setWaarde(gekregen);
      clearTimeout(verbergen.current);
      verbergen.current = setTimeout(() => setWaarde(null), ZICHTBAAR_MS);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-1">
      <span
        className={veld === "wachtwoord" ? "font-mono text-sm [overflow-wrap:anywhere]" : "text-sm whitespace-pre-wrap [overflow-wrap:anywhere]"}
        aria-label={waarde === null ? `${label} verborgen` : label}
      >
        {waarde === null ? "••••••••••" : waarde}
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={tonen} disabled={bezig} aria-label={`${label} ${waarde === null ? "tonen" : "verbergen"}`}>
        {waarde === null ? <Eye /> : <EyeOff />}
        {waarde === null ? "Tonen" : "Verberg"}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={kopieer} disabled={bezig} aria-label={`${label} kopiëren`}>
        {gekopieerd ? <Check className="text-success" /> : <Copy />}
        {gekopieerd ? "Gekopieerd" : "Kopieer"}
      </Button>
      <span className="sr-only" role="status">
        {gekopieerd ? `${label} gekopieerd` : ""}
      </span>
      {fout ? (
        <span role="alert" className="w-full text-xs text-destructive">
          {fout}
        </span>
      ) : null}
    </span>
  );
}

/** Telt af tot de kluis dichtgaat, en vernieuwt dan de pagina. */
export function Aftellen({ tot }: { tot: number }) {
  const [over, setOver] = useState(() => Math.max(0, tot - Date.now()));
  useEffect(() => {
    const klok = setInterval(() => {
      const rest = Math.max(0, tot - Date.now());
      setOver(rest);
      if (rest === 0) {
        clearInterval(klok);
        window.location.reload();
      }
    }, 1000);
    return () => clearInterval(klok);
  }, [tot]);
  const minuten = Math.floor(over / 60000);
  const seconden = Math.floor((over % 60000) / 1000);
  return (
    <span className="cijfers" suppressHydrationWarning>
      {minuten}:{String(seconden).padStart(2, "0")}
    </span>
  );
}

/** Een wachtwoordveld met een knop om een sterk wachtwoord voor te stellen. */
export function Wachtwoordveld({ voorstel, bestaand }: { voorstel: string; bestaand: boolean }) {
  const [waarde, setWaarde] = useState("");
  const [zien, setZien] = useState(false);
  return (
    <Veld
      label="Wachtwoord"
      htmlFor="wachtwoord"
      toelichting={bestaand ? "Leeg laten: het wachtwoord blijft zoals het is. Een nieuw wachtwoord telt als gewisseld." : undefined}
    >
      <div className="flex gap-1.5">
        <Input
          id="wachtwoord"
          name="wachtwoord"
          type={zien ? "text" : "password"}
          autoComplete="new-password"
          value={waarde}
          onChange={(e) => setWaarde(e.target.value)}
          maxLength={500}
          className="font-mono"
        />
        <Button type="button" variant="outline" size="icon" onClick={() => setZien(!zien)} aria-label={zien ? "Verberg wachtwoord" : "Toon wachtwoord"}>
          {zien ? <EyeOff /> : <Eye />}
        </Button>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1"
        onClick={() => {
          setWaarde(voorstel);
          setZien(true);
        }}
      >
        <Wand2 />
        Sterk wachtwoord voorstellen
      </Button>
    </Veld>
  );
}
