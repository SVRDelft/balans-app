# Koople: werklijst

Tijdelijke lijst bij `prompt-koople.md` (3 dec 2026). Verwijderen als alles af is.
Een nieuwe sessie gaat verder met: "ga verder met KOOPLE-TODO.md".

## (a) Velden en migratie
- [x] Veldtypes en velden per soort in `soorten.ts` (Over, tags, verwijzingen, telefoon, checklist, keuze, url)
- [x] Omzetting oud → nieuw (`omzetten.ts`), ook bij het lezen, idempotent
- [x] Prisma: `Kennisitem.slug` (uniek per soort), `Kluisitem`, `Kluisversie`; migratie veilig op bestaande data
- [x] Omzetten op de site met droge run (Beheer), versie per wijziging met reden "migratie Koople"
- [x] Script voor een droge run op een kopie van de database
- [x] Tests

## (b) Wikipagina's en links
- [x] `/koople/<soort>/<slug>` met infobox, Over, Gerelateerd, Wordt genoemd in, voettekst
- [x] Id- en oude adressen sturen door naar de slug; slug blijft bij titelwijziging
- [x] `[[Titel]]` en `[[Titel|tekst]]`, rode link → pagina aanmaken
- [x] Compacte lijst per soort met filters
- [x] Geschiedenis per pagina: versies, verschil, terugzetten
- [x] Waarschuwing "Check of dit nog klopt"
- [x] Tests (slugs, doorverwijzing, links, genoemd in)

## (c) Telefoonvelden
- [x] Mobiel en vast bij personen, ook 06; controle 8-20 tekens
- [x] Mobiel-blokkade buiten de telefoonvelden: "Zet telefoonnummers in het veld Telefoon"
- [x] `tel:`/`mailto:` met Kopieer
- [x] Tests

## (d) Zoekpagina en naam Koople
- [x] `/koople`, logo met koepel, ondertitel; `/kennisbank/...` en API's permanent door
- [x] Startpagina als zoekmachine, Ik voel me koepelig, Deze maand, Recent gewijzigd, categorieën
- [x] Resultaten met adres en gemarkeerd fragment
- [x] Navigatie, robots, proxy, titels

## (e) Kluis
- [x] AES-256-GCM met `KLUIS_SLEUTEL`; zonder sleutel duidelijke melding
- [x] Opnieuw wachtwoord, 10 minuten open
- [x] Tonen/Kopieer, na 30 s verborgen, auditlog; wijzigen/verwijderen/terugzetten met versleutelde versies
- [x] Niet in zoeken, exports, back-ups, logs
- [x] Accountpagina: "Inloggegevens: in de kluis"
- [x] Wissel-checklist
- [x] IBAN/BSN/ID/pincode geweigerd; vangnet in Koople verwijst naar de kluis
- [x] AANNAMES.md en DEPLOY.md, `.env.example`
- [x] Tests (versleutelen, niet in zoeken/exports, tonen in auditlog)

## (f) Overige
- [x] Categorieën als tags over de soorten heen
- [x] Pagina Wissel
- [x] Afdrukken/PDF
- [x] Mobiel, `/` naar de zoekbalk
- [x] Import nieuw en oud formaat
- [ ] OVERDRACHT.md, BEWERKEN.md bijwerken

## Klaar als
- [ ] `npm test`, `npm run lint`, typecheck, build
- [ ] Droge run op een kopie van de database: niets verloren
- [ ] Doorgelopen in de browser (desktop en 375 px)
- [ ] Commit en push naar `tu-server`; lijst voor het bestuur

## Waar ik ben
(a) t/m (e) klaar en gecommit, Wissel-pagina en afdrukken ook. Nog te doen: kluis en Wissel in de browser
doorlopen (lokale KLUIS_SLEUTEL staat in .env.local; dev-server herstarten), OVERDRACHT/BEWERKEN bijwerken,
build, push naar tu-server en de lijst voor het bestuur. Lokale database `svr` is al omgezet.
