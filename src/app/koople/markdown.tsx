import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { isNieuwAdres, vervangWikilinks, type Linkindex } from "@/lib/kennisbank/links";
import { knipOpKoppen } from "@/lib/kennisbank/tekst";

// HTML in de tekst wordt overgeslagen en onveilige adressen (javascript:) laat
// react-markdown zelf al weg, dus wat iemand typt wordt nooit uitgevoerd.
// [[Titel]] wordt vooraf een gewone link; een pagina die niet bestaat, rood.

const componenten: Components = {
  p: ({ children }) => <p className="my-2 leading-relaxed first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-6 marker:text-[#0A2A5E]">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="my-2 list-decimal space-y-1 pl-6">
      {children}
    </ol>
  ),
  a: ({ href, children }) =>
    href && isNieuwAdres(href) ? (
      <Link href={href} className="text-[#B42318] underline decoration-dotted underline-offset-2" title="Deze pagina bestaat nog niet; klik om hem aan te maken">
        {children}
      </Link>
    ) : href?.startsWith("/") && !href.startsWith("//") ? (
      <Link href={href} className="text-primary underline underline-offset-2">
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
        {children}
      </a>
    ),
  code: ({ children }) => <code className="rounded bg-muted px-1 py-0.5 text-[0.9em] break-words">{children}</code>,
  pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{children}</pre>,
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-lg border border-border [overflow-wrap:normal]">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="bg-[#0A2A5E] px-3 py-2 text-left font-semibold text-white">{children}</th>,
  td: ({ children }) => <td className="border-t border-border px-3 py-2 align-top">{children}</td>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-4 border-[#F6C400] bg-[#F5F9FC] px-4 py-1">{children}</blockquote>
  ),
  hr: () => <hr className="my-5 border-border" />,
  // Afbeeldingen van buiten zouden een verzoek naar een andere server sturen.
  img: ({ alt }) => <span className="text-muted-foreground">[afbeelding{alt ? `: ${alt}` : ""}]</span>,
};

/** Een stuk markdown zonder koppen die ergens naar verwijzen: korte velden en voorbeelden. */
export function Opmaak({ tekst, index }: { tekst: string; index?: Linkindex }) {
  return (
    <div className="[overflow-wrap:anywhere]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={componenten}>
        {index ? vervangWikilinks(tekst, index) : tekst}
      </ReactMarkdown>
    </div>
  );
}

const inlineComponenten: Components = { ...componenten, p: ({ children }) => <>{children}</> };

/** Eén regel met opmaak, zonder alinea eromheen: een punt in een lijst. */
export function Regel({ tekst, index }: { tekst: string; index?: Linkindex }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={inlineComponenten}>
      {index ? vervangWikilinks(tekst, index) : tekst}
    </ReactMarkdown>
  );
}

const KOPSTIJL: Record<number, string> = {
  1: "mt-8 mb-2 text-xl font-semibold text-[#0A2A5E]",
  2: "mt-8 mb-2 text-xl font-semibold text-[#0A2A5E]",
  3: "mt-7 mb-2 border-b-2 border-[#CFE2F3] pb-1 text-lg font-semibold text-[#0A2A5E]",
};

/** Een heel document; elk kopje heeft een anker om naar te verwijzen. */
export function Documenttekst({ tekst, index }: { tekst: string; index?: Linkindex }) {
  return knipOpKoppen(tekst).map((deel, i) => {
    // De paginatitel is de h1; daaronder nooit meer dan vier niveaus.
    const Kop = deel.kop ? (`h${Math.min(4, Math.max(2, deel.kop.niveau))}` as "h2" | "h3" | "h4") : null;
    return (
      <section key={i}>
        {Kop && deel.kop ? (
          <Kop
            id={deel.kop.id}
            className={`scroll-mt-4 ${KOPSTIJL[deel.kop.niveau] ?? "mt-5 mb-1 font-semibold"} target:bg-[#F6C400]/25`}
          >
            {deel.kop.tekst}
          </Kop>
        ) : null}
        <Opmaak tekst={deel.inhoud} index={index} />
      </section>
    );
  });
}
