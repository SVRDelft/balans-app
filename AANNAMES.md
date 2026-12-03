# Aannames

Alles wat tijdens het bouwen is ingevuld zonder dat het in de opdracht stond.
Loop dit door en corrigeer wat niet klopt; de meeste punten zijn in de app zelf
aan te passen.

---

## Moet je verifiëren

### Het aantal aangesloten studieverenigingen

De zestien uit de opdracht zijn geseed: TG, VvTP, Variscopic, Froude, ETV, PS,
LIFE, Curius, CH, ID, VSV, Stylos, MV, Hooke, Leeghwater en Bèta, allemaal
bijdrageplichtig. Je gaf zelf aan dat dit nog geverifieerd moet worden.
Toevoegen en verwijderen kan bij *Gegevens › Relaties*.

De jaarbijdrage wordt verdeeld over álle bijdrageplichtige verenigingen: bij
zestien is dat € 116,25 per stuk (€ 1.860 ÷ 16). Verandert het aantal, dan
verandert het bedrag per vereniging mee. Het scherm *Jaarfacturen bijdrage* laat
de verdeling zien vóórdat je iets aanmaakt.

### Het beginsaldo van het boekjaar

Beginsaldo bank en beginsaldo eigen vermogen staan allebei op € 0,00. Die zijn
niet uit de opdracht af te leiden — het boekjaar 2025-2026 sloot op − € 664,29,
maar dat is een resultaat en geen eindsaldo. Vul ze in bij *Beheer › Boekjaren*
zodra je de eindstand van vorig jaar hebt.

Staan bank en eigen vermogen niet gelijk, dan betekent dat dat er vorderingen of
schulden uit het vorige jaar zijn die niet apart zijn ingevoerd. De balans toont
dat verschil dan als losse regel, zodat hij altijd sluit en het verschil
zichtbaar blijft.

### De datum van het LBG

Het geseede evenement "LBG 2027" staat op 11 maart 2027. Dat is een plaatshouder;
pas hem aan zodra de zaal geboekt is.

### Gegevens van de vereniging

Adres, e-mailadres, IBAN en KvK-nummer zijn leeg. Ze staan op elke factuur en in
de herinneringstekst, dus vul ze in bij *Beheer › Instellingen*.

---

## Keuzes in het ontwerp

### De naam bij het inloggen

De opdracht vraagt één gedeeld wachtwoord én een auditlog dat vastlegt wie wat
wijzigde. Met alleen een gedeeld wachtwoord is die tweede eis niet in te vullen.
Daarom vraagt het inlogscherm naast het wachtwoord om je naam. Die naam wordt
niet gecontroleerd — het is geen beveiliging, het is een handtekening.

Bij echte accounts later vervang je alleen `controleerWachtwoord` en de inhoud
van `Sessie` in `src/lib/auth/sessie.ts`; de rest van de app gebruikt alleen
`sessie.naam`.

### Relaties hangen niet aan een boekjaar

De opdracht zegt dat alle gegevens aan een boekjaar hangen. Voor relaties is dat
bewust niet gedaan: de aangesloten verenigingen wisselen niet per jaar, en het
zou betekenen dat elk bestuur ze opnieuw moet invoeren. Facturen, uitgaven,
begrotingsposten, evenementen en banksaldi hangen wél aan een boekjaar.

### Prijs per persoon bij de omslag

De kosten gedeeld door het aantal bevestigd betalende personen komt zelden op een
heel aantal centen uit. De app rondt de prijs per persoon **naar boven** af, zodat
de kosten altijd gedekt zijn. Het verschil dat daardoor ontstaat is hoogstens
één cent per persoon — bij 181 deelnemers dus minder dan twee euro — en wordt in
de afstemming getoond als afronding, niet als fout.

Je mag een hogere prijs invullen dan de kostprijs, bijvoorbeeld om op een rond
bedrag uit te komen. Een **lagere** prijs weigert de app: daarmee zou het verlies
bij voorbaat vaststaan, en dat is precies wat dit systeem moet voorkomen.

Dit is bij de review van september 2026 bewust zo gehouden. Het alternatief is de
restcent exact verdelen, zodat de som van de deelfacturen precies het totaal is
(de functie `verdeelCenten` doet dat al voor de jaarfacturen). Nadeel daarvan is
dat deelnemers onderling een cent verschillen op hun factuur. De afweging was:
een paar euro overdekking die zichtbaar op de afstemming staat is te verkiezen
boven facturen die niet allemaal hetzelfde bedrag noemen.

### Wanneer telt een factuur mee

Uitgangspunt is het baten-lastenstelsel: een factuur telt mee als opbrengst zodra
hij op *verstuurd* staat, en een uitgave telt mee zodra hij geregistreerd is,
ongeacht of er al betaald is. Dat past bij de balans die de opdracht beschrijft,
met debiteuren aan de ene en crediteuren aan de andere kant.

Concepten tellen niet mee. Oninbaar afgeboekte en gecrediteerde facturen ook
niet: geld dat niet komt, is geen opbrengst.

Eén uitzondering: in de **afstemming per evenement** tellen concepten wél mee.
Daar is de vraag of de kosten volledig zijn doorbelast, en dat zijn ze zodra de
facturen gemaakt zijn. Dat de factuur nog verstuurd moet worden, wordt er apart
bij vermeld.

### Ouderdom van debiteuren

Gerekend vanaf de **factuurdatum**, niet vanaf de vervaldatum. Bij de standaard
betaaltermijn van 30 dagen valt "meer dan 30 dagen open" samen met "over de
vervaldatum heen".

### Doorbelasting op een uitgavenpost

Staat er een factuurregel op een uitgavenpost, dan wordt dat bedrag van de
gerealiseerde kosten op die post afgetrokken in plaats van als opbrengst
geteld. Dat is wat een doorbelasting is. In de praktijk zul je facturen bijna
altijd op een inkomstenpost boeken; het formulier zet die daarom bovenaan.

### Bonnetjes in de database

Bonnetjes en leveranciersfacturen worden als bestand in de database bewaard, niet
op schijf. Twee redenen: een back-up van de database bevat dan de volledige
administratie inclusief bijlagen, wat de overdracht een stuk simpeler maakt, en
de app heeft geen schrijfbaar bestandssysteem nodig — dat is op Vercel ook niet
beschikbaar.

Maximaal 4 MB per bestand, in JPG, PNG, WEBP, HEIC of PDF. Die grens staat in
`src/lib/bijlagen.ts` en hoort samen met `bodySizeLimit` in `next.config.ts`, dat
op 4,5 MB staat: het verschil is de ruimte voor de rest van het formulier binnen
de requestlimiet van Vercel. Verhoog je de een, doe dan ook de ander.

### Losse namen als deelnemer

Een deelnemer mag een losse naam zijn in plaats van een bestaande relatie. Op het
moment dat de omslag berekend wordt heeft de app wél een relatie nodig, want een
factuur gaat naar iemand. Voor losse namen maakt de app dan eenmalig een relatie
van het type *persoon* aan, of hergebruikt een bestaande relatie met dezelfde
naam.

### Naheffing over dezelfde deelnemers

Een naheffing gaat over de deelnemers uit de **eerste** omslagronde, ook als de
deelnemerslijst daarna is gewijzigd. Dat is wat de opdracht vraagt en het is ook
het enige dat verdedigbaar is: iemand die er bij het evenement niet was, kun je
achteraf geen extra rekening sturen.

### De bankimport wijkt af van de oorspronkelijke opdracht

De opdracht was uitdrukkelijk: *"Er komt geen koppeling met de bank — niet nu, en
ontwerp er ook niet omheen."* Er zit nu wél een import van MT940-afschriften in.

Het verschil met wat toen bedoeld werd: de app praat niet met de bank. Er is geen
API, geen inloggegevens, geen machtiging. Je downloadt zelf een bestand bij ABN
AMRO en leest dat in, en elke voorgestelde koppeling bevestig je met de hand
voordat er geboekt wordt. In die zin is het hetzelfde handwerk als overtypen,
alleen zonder de typefouten.

Maar het is wel degelijk "eromheen ontworpen": er zijn twee modellen bijgekomen
(`Bankimport` en `Bankmutatie`), een schermenreeks en een MT940-parser die
onderhouden moet worden. Wie dit niet wil, kan het scherm uit de navigatie halen;
de rest van de administratie werkt er niet van afhankelijk.

### Bankbetalingen herkennen op naam en bedrag

Een betaling zonder factuurnummer wordt voorgesteld als de naam van de relatie
als los woord bij de betaler of in de omschrijving staat en het bedrag precies
gelijk is aan wat er openstaat. Algemene woorden als *Studievereniging*,
*Stichting* en *Delft* tellen daarbij niet mee. Heeft dezelfde vereniging
meerdere open facturen van dat bedrag, dan wordt de oudste voorgesteld, maar niet
aangevinkt. Staat er iets in de omschrijving dat op een ander factuurnummer lijkt,
dan gokt de app niet. Een voorstel op alleen het bedrag staat nooit vooraf
aangevinkt.

Een ontvangst die als *inkomst zonder factuur* geboekt wordt, krijgt een eigen
factuurnummer en staat meteen op betaald. Zo blijft elke ontvangst op één plek
(facturen) terug te vinden en klopt de nummerreeks.

### Betalingen kunnen hard verwijderd worden

Een factuur kan alleen weg zolang hij concept is, en een uitgave alleen zolang
hij niet in een omslag verdeeld is. Voor **betalingen** geldt die bescherming
niet: een geregistreerde betaling kan verwijderd worden, en dan is hij weg. Ook
het terugdraaien van een bankimport verwijdert betalingen en uitgaven definitief.

Er blijft wel een spoor: elke verwijdering komt met bedrag, factuurnummer en
gebruiker in het auditlog. Voor een kascommissie is dat meestal genoeg, maar het
is geen echte softe verwijdering.

Ook dit is bij de review van september 2026 bewust zo gelaten. Wil een volgend
bestuur het strenger, dan is dat een schemawijziging (een `verwijderdOp`-kolom op
`Betaling`) plus aanpassing van elke plek die betalingen optelt — met name
`hertelFactuur` en `haalBoekjaarCijfers`.

### Verwijderen versus archiveren

Een relatie die al aan facturen, uitgaven of evenementen hangt wordt bij
"verwijderen" op non-actief gezet in plaats van weggegooid. De historie moet
overdraagbaar blijven.

Een uitgave die al in een omslag is verdeeld is niet meer te verwijderen en het
bedrag ervan niet meer te wijzigen: de facturen die eruit volgden zijn dan al
verstuurd.

### PDF's worden niet opgeslagen

De factuur-PDF wordt gemaakt op het moment dat je hem opvraagt. Dat kan omdat een
verstuurde factuur niet meer te wijzigen is, dus het resultaat is elke keer
hetzelfde. Een concept-PDF krijgt een duidelijk stempel CONCEPT.

### Geen btw

De SVR is niet btw-plichtig, dus facturen tonen geen btw. De schakelaar en het
percentage staan op één plek, bij *Beheer › Instellingen*. Let op: er wordt op dit
moment alleen een regel op de factuur mee aangepast; gaat de SVR echt btw
afdragen, dan moet er ook btw-berekening per factuurregel bij komen.

---

## Technische keuzes die afwijken

### Prisma met Postgres voor Vercel

Prisma 7 gebruikt `@prisma/adapter-pg`. De administratie, bijlagen en gekozen
logo's staan in Neon Postgres in Frankfurt. Productie heeft een aparte database;
Preview en Development delen de ontwikkelgegevens. De oude SQLite-migraties
blijven als archief beschikbaar. Zie [MIGRATIE.md](MIGRATIE.md).

### Voorraad per boekjaar

Aantallen en boekwaarde per stuk worden voor de begin- en huidige stand bewaard.
De huidige waarde staat op de balans; de mutatie telt mee in het resultaat.
Beginnende voorraad is bestaand vermogen en geen opbrengst. Aankopen moeten ook
bij Uitgaven worden geregistreerd. Een voorraadpost met beginvoorraad wordt niet
verwijderd wanneer hij is opgebruikt; het huidige aantal wordt dan nul.

### Verbruik van spullen telt op de begrotingspost

Aan een voorraadpost kan een begrotingspost hangen. Verlaag je het aantal, dan
telt de waarde die daarmee verdwijnt als kosten op die post, zodat begroot
tegenover gerealiseerd blijft kloppen. Geef je twee dassen van € 5,00 weg, dan
staat er € 10,00 gerealiseerd op *SVR-dassen en -strikken*, met eronder de
toelichting dat het om voorraadverbruik gaat.

**Voer dat verbruik niet óók in bij Uitgaven.** Dan zou het dubbel geteld worden,
en bovendien komt er een betaling of een schuld aan een leverancier in de
administratie die er niet is; dat loopt meteen mis in de controle op het
banksaldo. Uitgaven zijn voor geld dat de deur uit gaat, voorraadverbruik voor
waarde die de deur uit gaat.

Het teken werkt beide kanten op. Koop je voor € 100,00 nieuwe dassen, dan staat
die € 100,00 als uitgave in de administratie en groeit de voorraad met € 100,00;
per saldo nul, want je hebt geld voor spullen geruild. Pas als je ze weggeeft
worden het kosten. Verkoop je spullen, maak dan gewoon een factuur voor de
opbrengst; de voorraaddaling is dan de kostprijs ervan.

Spullen zonder begrotingspost blijven op één verzamelregel *Voorraadmutatie* in
de exploitatie staan, precies zoals daarvoor. De berekening zit in
`src/lib/finance/voorraadtoerekening.ts` en is getest op dubbeltelling.

### shadcn/ui zonder Radix

De componenten in `src/components/ui/` volgen de conventies van shadcn/ui: zelfde
mappen, zelfde `cn`-helper, zelfde CSS-variabelen. Voor keuzelijsten,
aankruisvakjes en dialogen zijn gewone HTML-elementen gebruikt in plaats van
Radix. Die versturen vanzelf mee met het formulier, werken zonder JavaScript en
schelen een hoop code.

`components.json` staat er wel, dus `npx shadcn@latest add dialog` werkt gewoon
als je later iets van shadcn nodig hebt.

### Geen enums in het datamodel

SQLite kent geen enums. De toegestane waarden staan als constanten in
`src/lib/domein.ts`. Zo werkt hetzelfde schema op SQLite en op Postgres.

### Vitest 4 in plaats van 5

Vitest 5 vraagt om `@types/node` 22 of nieuwer en liep vast op de npm-versie die
bij Node 20 hoort. Vitest 4 doet hetzelfde werk.

### MariaDB in plaats van Postgres, met de app op de TU-server

De app verhuist van Vercel met Neon Postgres naar de webhosting van de TU Delft,
waar alleen MariaDB 10.11 draait. Dat dwong een paar keuzes af:

- Prisma gebruikt de driver adapter `@prisma/adapter-mariadb`: pure JavaScript,
  zodat er niets gecompileerd hoeft te worden op een server waarvan we het
  besturingssysteem niet kennen.
- Alle vrije tekst heeft `@db.Text` in het schema. Zonder dat maakt MySQL er een
  `VARCHAR(191)` van en worden lange omschrijvingen afgekapt.
- `mode: "insensitive"` is uit de zoekfilters gehaald. Dat bestaat alleen in
  Postgres; MariaDB vergelijkt met `utf8mb4_unicode_ci` al zonder op hoofdletters
  te letten.
- Zolang de overstap niet rond is, draait de bestaande app gewoon door op Vercel
  met Postgres. Het werk voor de TU-server staat op de branch `tu-server`; de
  branch `main` blijft de versie die live staat.

### Logo controleren zonder sharp

`sharp` is een gecompileerde bibliotheek en kan niet mee naar de TU-server. Het
controleren van een geüpload logo gebeurt nu in `src/lib/afbeelding.ts`: dat
leest alleen de kop van het bestand (PNG-signatuur en IHDR, of de JPEG-markeringen)
en haalt daar het echte type en de afmetingen uit. Een bestand dat zich voordoet
als afbeelding valt daarmee nog steeds af, en animaties (APNG) en bestanden met
meerdere beelden worden geweigerd.

Wat vervalt: de pixels worden niet meer gedecodeerd, dus een bestand met een
geldige kop maar een beschadigde inhoud komt er nu doorheen. Het wordt bewaard
zoals het is en alleen getoond, nooit uitgevoerd, dus het ergste geval is een
logo dat scheef in de PDF staat. Verkleinen gebeurt niet meer; upload een logo
van een redelijk formaat (maximaal 2 MB en 16 megapixels).

### Accounts met een eigen wachtwoord, geen inloglink per e-mail

De opdracht vroeg om persoonlijke accounts met een magic link per e-mail via
SMTP. Dat is op verzoek van het bestuur vervallen: er komt geen `noreply@`-adres
en geen mailserver. In plaats daarvan maakt het bestuur accounts aan en krijgt
iedereen een wachtwoord dat de app verzint en één keer toont. Bij de eerste keer
inloggen moet dat vervangen worden door een eigen wachtwoord.

Wat dat kost: een wachtwoord moet mondeling of via een eigen kanaal worden
doorgegeven, en wie het kwijt is moet het bestuur vragen. Wat het oplevert: geen
mailserver, geen afhankelijkheid van een mailbox die bij een bestuurswissel mee
moet, en inloggen werkt ook als de mail eruit ligt.

Wachtwoorden worden gehasht met **scrypt** uit Node zelf (`node:crypto`), niet
met bcrypt: dat laatste is een gecompileerde bibliotheek en kan niet mee naar de
server van de TU Delft. De instellingen staan in de hash zelf, zodat ze later
zwaarder gezet kunnen worden zonder dat bestaande wachtwoorden ongeldig worden.

Mislukte pogingen worden geteld in de database (tabel `Inlogpoging`), per
e-mailadres én per IP-adres: tien pogingen binnen een kwartier en het is een
kwartier dicht. In het geheugen zou die teller niets waard zijn, want Passenger
draait meerdere processen naast elkaar.

### De rol komt uit de database, niet uit het cookie

In het sessiecookie staat wie je bent en welke rol je had bij het inloggen, maar
bij elk verzoek wordt het account opnieuw opgezocht. Een account dat is uitgezet
of een rol die is veranderd geldt daardoor meteen, ook als het cookie nog dagen
blijft staan. Dat kost één query per verzoek; dat is het waard.

De controle zelf staat op één plek (`src/lib/auth/server.ts`) en wordt afgedwongen
door een test die élke pagina, server action en API-route van `/beheer` langsloopt
(`src/lib/auth/toegang.test.ts`). Die test vond bij het schrijven meteen zes
schermen die alleen op de proxy leunden.

### Het portaal is bijna helemaal voor alle verenigingen tegelijk

Mededelingen, vergaderingen en documenten in het portaal zijn voor iedereen met
een account zichtbaar; er zit niets in dat maar voor één vereniging bedoeld is.
Dat staat ook als waarschuwing boven het beheerscherm.

Eén onderdeel is wél per vereniging: **jullie facturen**. Een vereniging ziet daar
haar eigen facturen met het openstaande bedrag, en kan de PDF downloaden. Dat
scheelt het bestuur het heen-en-weer mailen van "wat staat er nog open?".

Zo'n account hangt aan precies één relatie, en dat hoeft geen studievereniging te
zijn: ORAS en Lijst Bèta krijgen ook facturen van de SVR en kunnen er dus net zo
goed een krijgen.

De regel daarbij: filteren op `relatieId` uit de **sessie** en nooit op een id uit
de URL. Dat gebeurt op twee plekken, en nergens anders:

- `haalEigenRekening(relatieId)` in `src/lib/portaal/gegevens.ts`, waar de
  aanroeper de relatie uit de sessie meegeeft;
- de route `/api/facturen/[id]/pdf`, die eerst de relatie van de factuur opzoekt en
  pas daarna het document maakt. Het bestuur mag elke factuur; een vereniging
  alleen haar eigen, en nooit een concept — dat is nog niet verstuurd. Er staan
  tests naast die route die dat afdwingen.

### Bestanden op schijf, niet in de database

Bonnetjes bij uitgaven staan als bytes in de database (dat was er al). De
bestanden van het portaal staan op schijf in `storage/`, omdat agenda's en
notulen groter zijn en met tientallen tegelijk komen. Gevolg: een back-up van
alleen de database is niet genoeg — `storage/` moet mee. Dat staat in DEPLOY.md
en in de README.

Alles loopt via één module (`src/lib/portaal/opslag.ts`). Wie later naar Vercel
moet, vervangt alleen die module door opslag bij een dienst als Vercel Blob.

### De homepage: wat gecontroleerd is en wat nog open staat

De websites van de vijftien verenigingen in `content/verenigingen.json` zijn
stuk voor stuk opgevraagd; alle vijftien gaven antwoord. Verandert er een adres,
pas het dan in dat bestand aan. Laat je `website` leeg, dan blijft de vereniging
gewoon in de lijst staan, maar zonder link.

Over de inhoud van de homepage is niets verzonnen: de teksten over het Algemeen
Bestuur, het dagelijks bestuur, de informanten, de vier overleggen, de tradities
en de geschiedenis komen uit de opdracht van het bestuur. Bestuursnummers zijn
bewust **niet** omgerekend naar jaartallen; bij het 41e en 45e bestuur staat
daarom geen jaar.

Wat nog ingevuld moet worden staat als `[IN TE VULLEN: …]` in `content/`. Zulke
notities zijn lokaal zichtbaar, maar worden op de echte site weggelaten
(`src/lib/placeholders.ts`). Op dit moment staat er niets meer open.

De tafel in de opening en het filter bij de vijftien zijn gemaakt met CSS en
SVG. Het filter heeft JavaScript nodig; staat dat uit, dan staan alle vijftien
verenigingen er gewoon. De tafel werkt volledig zonder JavaScript.

### De lettertypen laadden de verkeerde helft

Young Serif en Instrument Sans stonden wel op de server, maar alleen de
**latin-ext**-subset: het stuk met de zeldzame tekens, zonder de gewone letters.
De browser viel daardoor terug op Arial, en alleen letters als de "A" van "Aan
tafel" kwamen uit het echte lettertype. Nu staan beide subsets in `public/fonts`
en declareert `publiek.css` ze zelf met de bijbehorende `unicode-range`, in
plaats van via `next/font/local`. Zo is in één bestand te zien wat er geladen
wordt.

### Het Landelijk Bestuursgala is niet meer landelijk

Volgens de inwerkstukken van DB 61 was het LBG ooit echt landelijk en is het dat
nu niet meer; het is het gala voor de Delftse besturen, op een locatie buiten de
stad. De datum (31 mei 2027) staat in `content/jaar.json` en moet elk jaar
worden bijgewerkt.

### Dé DDB wordt niet door de SVR georganiseerd

De SVR plant de borrels in; per editie organiseren een paar verenigingen er één.
Daarom heet de sectie nu "Waar je ons tegenkomt" en niet meer "Wat we
organiseren": die kop klopt ook voor de Dodenherdenking en Dé DDB.

## Verbeterronde november 2026

### Te bevestigen: notulen binnen vijf werkdagen, of drie dagen?

Op `/bestuur` staat bij "Transparant over wat de SVR doet": "Notulen van elke
vergadering gaan binnen vijf werkdagen naar alle verenigingen." Dat komt uit het
conceptbeleid van DB 62. Niet aangepast; bevestig of het vijf werkdagen of drie
dagen is, en pas zo nodig `content/beleid.md` aan.

### Een vergadering duurt in de agenda-feed twee uur

Er staat nergens een eindtijd vast. De feed (`/agenda/<sleutel>` en
`/portaal/agenda`) zet daarom elke vergadering op twee uur vanaf de begintijd
(`VERGADERDUUR_MINUTEN` in `src/lib/portaal/agenda.ts`). In de agenda staan
alleen datum, tijd, overleg, ontvangende vereniging en locatie: geen stukken,
geen bedragen.

### "Lijst Bèta" en de relatie "Bèta" zijn dezelfde

Het automatisch koppelen van facturen aan een portaallogin gebeurt alleen bij een
exacte naam: de korte, gewone of officiële naam uit `content/verenigingen.json`.
Voor de informanten geldt "Lijst Bèta" = "Bèta" en "ORAS" = "ORAS"
(`informantSleutel` in `src/lib/verenigingen.ts`). Een koppeling die het bestuur
zelf kiest, ook "Geen facturen", wordt nooit door de automatische overschreven.

### De weergavenaam komt uit content, de database blijft zoals hij is

Een relatie heet in de administratie soms "CH", "VSV" of "i.d". In lijsten en
keuzemenu's toont de app de naam uit `content/verenigingen.json`; de relatie zelf
(en dus de naam op verstuurde facturen) blijft ongemoeid. Op `/beheer/relaties`
staat de naam zoals die in de administratie staat, want daar pas je hem aan.

### Doorbelasten op een kostenpost is vaak bedoeld

Een factuurregel op een kostenpost verlaagt die kosten (doorbelasting, bijvoorbeeld
bij omgeslagen evenementen). De factuurpagina biedt daarom alleen aan de regels
naar een opbrengstpost te verplaatsen als de kostenpost daardoor onder nul staat.
De app verplaatst nooit iets uit zichzelf.

### "Nog niet beschikbaar" alleen binnen 14 dagen

Een vergadering zonder stukken toont die tekst alleen als hij binnen veertien
dagen valt (en niet afgelast is). Daarbuiten staat er niets.

### De werving begint in december

Eén waarde, `wervingStart` in `content/bestuur.json`, wordt gebruikt op
`/bestuur-worden` en in het beleidspunt op `/bestuur`. Het verborgen blok voor
"wat het oplevert" en ervaringen van oud-bestuurders staat in
`content/bestuur-worden-extra.md`; zolang daar alleen een notitie staat, toont de
site niets.

## Kennisbank, december 2026

### De inhoud staat in de database, niet in `content/kennisbank/`

De opdracht ging uit van een privérepository. Deze repository (en de branch
`deploy`) is openbaar; namen, bankprocedures en interne stukken kunnen daar niet
in. Alles is daarom op de site zelf te bewerken. Het script `kennisbank:build` uit
de opdracht is daardoor niet nodig: zoeken leest de database.

### `/kennisbank` in plaats van `/beheer/kennisbank`

Een eigen deel van de site met een eigen menu, met dezelfde controle op het
bestuur. `/beheer/kennisbank` stuurt door.

### Wat bewust ontbreekt

Mobiele nummers in de archiefstukken zijn weggehaald. De deelnemerslijsten van
het Delftsch Overleg uit 2015-2017 zijn geen personenkaartjes. Een bloemist en
een notaris worden in de opdracht genoemd, maar staan niet in de bron.

### Een titel is de sleutel bij inlezen

Inlezen voegt alleen toe: een document met hetzelfde adres, of een kaartje met
dezelfde soort en titel, blijft zoals het is.

## Koople, december 2026

De kennisbank heet nu Koople en staat op `/koople`. Alle oude adressen
(`/kennisbank/...`, ook de API en `/beheer/kennisbank`) sturen permanent door;
oude ankers naar een kaartje (`#id`) stuurt de lijstpagina in de browser door
naar de eigen pagina.

### Omzetten op de site, niet in een script op de server

De omzetting van de oude kaartjes staat in **Koople › Beheer**, met een droge run
op dezelfde pagina. Zo is er geen shell op de TU-server nodig. Hetzelfde kan op
een laptop met `npx tsx scripts/koople-omzetten.mts` (droge run) en `--schrijf`.
Tot je omzet, leest de app oude kaartjes al in de nieuwe vorm; omzetten maakt het
blijvend, geeft elke pagina een eigen adres en zet regels die een bestaande
pagina noemen om in links. Datum en naam van de laatste wijziging blijven staan,
omdat de inhoud niet opnieuw is nagekeken. De droge run op een kopie van de
lokale database: 248 van 248 pagina's omgezet, geen woord verloren; een tweede
keer verandert er niets.

Keuzes daarin: *periode* bij de jaarkalender heet nu *Wanneer precies*; *waar*
bij accounts blijft naast *Website* bestaan, want vaak is het geen adres
(“Plesk → Databases”). Regels bij *Vaste vergaderingen*, *Deadlines* en *Wie*
die geen bestaande pagina zijn, gaan naar Over; bij *Contacten* en
*Hoofdstukken* blijven alle namen staan (rood als de pagina niet bestaat), zoals
de opdracht vroeg.

### Adressen en links

Het adres komt uit de titel en blijft daarna gelijk, ook als de titel verandert;
een `[[link]]` met de oude titel vindt de pagina dan via dat adres. Bij twee
pagina's met dezelfde titel wint de soort die eerder in het menu staat; schrijf
dan de titel net anders. Een link toont de tekst zoals je hem typt.

### Check of dit nog klopt

Telt de datum bij *Stand* (bijvoorbeeld “nov 2026”); staat daar niets leesbaars,
dan de laatste wijziging. Ouder dan twaalf maanden geeft de waarschuwing, net als
een persoon met status *check*.

### Telefoonnummers

Alleen in *Telefoon mobiel* en *Telefoon vast* bij personen. Overal anders, ook in
documenten, weigert de app een mobiel nummer met “Zet telefoonnummers in het veld
Telefoon”. Vaste nummers (receptie, secretariaat) mogen wel in tekst.

### De kluis

Het bestuur wilde de inloggegevens bij de accounts. Gewone velden zouden in het
zoeken, de exports, de back-ups en de geschiedenis terechtkomen; daarom een
aparte kluis:

- **Versleuteld met AES-256-GCM.** Gebruikersnaam, wachtwoord en notitie, en ook
  de bewaarde vorige versies. De sleutel staat alleen in `KLUIS_SLEUTEL` op de
  server. Wie een back-up van de database heeft, kan de kluis dus niet lezen.
- **Opnieuw je wachtwoord**, daarna tien minuten open (een koekje dat alleen
  voor jouw account geldt). Na tien keer fout een kwartier dicht.
- **Elke keer tonen of kopiëren staat in het auditlog**, net als openen,
  wijzigen, verwijderen, terugzetten en afvinken bij de wissel. Nooit de waarde.
- **Nergens anders**: niet in zoeken, niet in de export van Koople, niet in de
  volledige back-up, niet in de SQL-export. Een test bewaakt dat.
- **Geen IBAN's, BSN's, nummers van identiteitsbewijzen of pincodes**, ook niet
  versleuteld: die zijn persoonlijk en gaan niet over bij de wissel. Het
  wachtwoord zelf wordt niet op vorm gecontroleerd (een willekeurig wachtwoord
  kan toevallig op zo'n nummer lijken), behalve 4 tot 6 cijfers: dat is een
  pincode.
- **Wissel**: een wachtwoord dat na 15 augustus is veranderd (of afgevinkt),
  telt als gewisseld voor dat bestuursjaar. Een nieuw wachtwoord opslaan vinkt
  vanzelf af.
- De titel en het webadres staan niet versleuteld: die zijn nodig voor de lijst
  en het auditlog, en staan ook op de accountpagina's.

**`KLUIS_SLEUTEL` instellen.** Maak een sleutel op je eigen laptop met
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, en
zet hem in Plesk bij **Websites & Domains › svr.tudelft.nl › Node.js › Custom
environment variables** als `KLUIS_SLEUTEL`. Klik **Apply** en **Restart App**.
Zonder sleutel staat de kluis uit en zegt de kluispagina dat; de rest werkt.

**Bij de wissel doorgeven.** De sleutel hoort bij de SVR, niet bij een persoon:
geef hem persoonlijk door (op papier of in een wachtwoordbeheerder), nooit per
mail of in een chat. Verander hem niet: een nieuwe sleutel kan de oude inhoud
niet lezen. Moet hij toch anders (uitgelekt), haal dan eerst alles uit de kluis,
zet de nieuwe sleutel en vul de kluis opnieuw.
