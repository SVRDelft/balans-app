import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { leesSvr, leesTekst, leesVerenigingen } from "@/lib/content";

import { Blokken } from "../blokken";

export const dynamic = "force-static";

// One short English page, not a translation of the whole site: what the SVR is,
// the four meetings, the fifteen associations and how to reach us. The text is
// in content/en.md. It only goes live when svr.json says so
// (engelsePaginaLive); until then it can be reviewed locally.
const live = () => leesSvr().engelsePaginaLive === true;

export function generateMetadata(): Metadata {
  return {
    title: "In English",
    description:
      "The Study Associations Council of Delft (SVR): what it is, its four meetings and the fifteen study associations of TU Delft.",
    alternates: { languages: { nl: "/", en: "/en" } },
    robots: live() ? undefined : { index: false, follow: false },
  };
}

export default function EngelsePagina() {
  if (!live() && process.env.NODE_ENV === "production") notFound();

  const tekst = leesTekst("en");
  const svr = leesSvr();
  const verenigingen = leesVerenigingen();

  return (
    <section className="vlak wit" lang="en">
      <div className="binnen tekst">
        <h1>{tekst.titel}</h1>
        <Blokken blokken={tekst.blokken} />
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

        <h2>The fifteen study associations</h2>
        <p>In order of founding, oldest first.</p>
        <ul>
          {verenigingen.map((vereniging) => (
            <li key={vereniging.slug}>
              {vereniging.website ? (
                <a href={vereniging.website} target="_blank" rel="noopener noreferrer">
                  {vereniging.officieel ?? vereniging.naam}
                </a>
              ) : (
                (vereniging.officieel ?? vereniging.naam)
              )}{" "}
              <span lang="nl">({vereniging.faculteit}{vereniging.opgericht ? `, ${vereniging.opgericht}` : ""})</span>
            </li>
          ))}
        </ul>

        <h2>Contact</h2>
        <p>
          Questions about the SVR, a meeting or working together? Email the board at{" "}
          <a href={`mailto:${svr.email}`}>{svr.email}</a>. Our office is at {svr.adres},{" "}
          {svr.plaats}.
        </p>
      </div>
    </section>
  );
}
