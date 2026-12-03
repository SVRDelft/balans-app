import type { Metadata } from "next";

import { leesBestuur, leesSvr, leesTekst } from "@/lib/content";

import { toonBlok } from "@/lib/placeholders";

import { Blokken } from "../blokken";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Bestuur worden",
  description:
    "Wat het dagelijks bestuur van de StudieVerenigingenRaad Delft doet, de drie functies en hoe je solliciteert.",
  openGraph: {
    title: "Bestuur worden bij de SVR Delft",
    description:
      "Een parttime bestuursjaar naast je studie, samen met bestuurders van andere studieverenigingen.",
  },
};

export default function BestuurWorden() {
  const bestuur = leesBestuur();
  const tekst = leesTekst("bestuur-worden", {
    "STOF-MAANDEN": bestuur.stofMaanden ?? "[IN TE VULLEN: aantal]",
    WERVING: bestuur.wervingStart ?? "[IN TE VULLEN: maand]",
  });
  // Ruimte voor wat een bestuursjaar oplevert en ervaringen van oud-bestuurders.
  // Zolang content/bestuur-worden-extra.md alleen een notitie bevat, blijft dit leeg.
  const extra = leesTekst("bestuur-worden-extra");
  const heeftExtra = toonBlok(
    [...extra.blokken, ...extra.secties].length > 0 ? JSON.stringify(extra) : "[IN TE VULLEN]",
  );
  const svr = leesSvr();

  return (
    <section className="vlak wit">
      <div className="binnen tekst">
        <h1>{tekst.titel}</h1>
        <Blokken blokken={tekst.blokken} />
        <p>
          <a className="knop" href={`mailto:${svr.email}`}>
            Mail het bestuur
          </a>
        </p>
        {tekst.secties.map((sectie) => (
          <div key={sectie.kop}>
            <h2>{sectie.kop}</h2>
            <Blokken blokken={sectie.blokken} />
            {sectie.onderdelen.map((onderdeel) => (
              <div key={onderdeel.kop}>
                <h3>{onderdeel.kop}</h3>
                <Blokken blokken={onderdeel.blokken} />
              </div>
            ))}
          </div>
        ))}
        {heeftExtra ? (
          <>
            <Blokken blokken={extra.blokken} />
            {extra.secties.map((sectie) => (
              <div key={sectie.kop}>
                <h2>{sectie.kop}</h2>
                <Blokken blokken={sectie.blokken} />
              </div>
            ))}
          </>
        ) : null}
        <p style={{ marginTop: "2rem" }}>
          <a className="knop" href={`mailto:${svr.email}`}>
            Stel je vraag aan het bestuur
          </a>
        </p>
      </div>
    </section>
  );
}
